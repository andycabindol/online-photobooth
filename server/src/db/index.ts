import Database from 'better-sqlite3';
import fs from 'fs';
import { DATA_DIR, DB_PATH } from '../config.js';
import { SCHEMA } from './schema.js';

export type GoldenTicketMode = 'OFF' | 'ARMED' | 'FIRED';

export interface Settings {
  golden_ticket_mode: GoldenTicketMode;
  golden_ticket_probability: number;
  force_next_golden: number;
  golden_ticket_arm_at: string | null;
}

export interface SessionRow {
  id: string;
  created_at: string;
  code: string;
  is_golden_ticket: number;
  background_id: string | null;
  final_background_id: string | null;
  photo_filename: string;
  message: string | null;
}

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.exec(SCHEMA);
    migrateSessionsMessage();
    migrateSettingsColumns();
    initDefaults();
  }
  return db;
}

function migrateSessionsMessage(): void {
  const cols = db.prepare('PRAGMA table_info(sessions)').all() as { name: string }[];
  if (!cols.some((c) => c.name === 'message')) {
    db.prepare('ALTER TABLE sessions ADD COLUMN message TEXT').run();
  }
}

function migrateSettingsColumns(): void {
  const cols = db.prepare('PRAGMA table_info(settings)').all() as { name: string }[];
  if (!cols.some((c) => c.name === 'golden_ticket_arm_at')) {
    db.prepare('ALTER TABLE settings ADD COLUMN golden_ticket_arm_at TEXT').run();
  }
}

function initDefaults(): void {
  const settings = db.prepare('SELECT id FROM settings WHERE id = 1').get();
  if (!settings) {
    db.prepare(
      `INSERT INTO settings (id, golden_ticket_mode, golden_ticket_probability, force_next_golden)
       VALUES (1, 'OFF', 0.01, 0)`
    ).run();
  }

  const award = db.prepare('SELECT id FROM golden_ticket_award WHERE id = 1').get();
  if (!award) {
    db.prepare('INSERT INTO golden_ticket_award (id, awarded, session_id, awarded_at) VALUES (1, 0, NULL, NULL)').run();
  }

  const fired = db.prepare("SELECT golden_ticket_mode FROM settings WHERE id = 1").get() as Settings | undefined;
  const awarded = db.prepare('SELECT awarded FROM golden_ticket_award WHERE id = 1').get() as { awarded: number } | undefined;
  if (awarded?.awarded === 1 && fired?.golden_ticket_mode !== 'FIRED') {
    db.prepare("UPDATE settings SET golden_ticket_mode = 'FIRED', force_next_golden = 0 WHERE id = 1").run();
  }
}

function applyGoldenTicketSchedule(): void {
  if (isGoldenTicketAwarded()) return;
  const row = getDb()
    .prepare('SELECT golden_ticket_arm_at FROM settings WHERE id = 1')
    .get() as { golden_ticket_arm_at: string | null } | undefined;
  if (!row?.golden_ticket_arm_at) return;
  if (new Date(row.golden_ticket_arm_at).getTime() <= Date.now()) {
    getDb()
      .prepare("UPDATE settings SET golden_ticket_mode = 'ARMED', golden_ticket_arm_at = NULL WHERE id = 1")
      .run();
  }
}

export function getSettings(): Settings {
  applyGoldenTicketSchedule();
  return getDb()
    .prepare(
      'SELECT golden_ticket_mode, golden_ticket_probability, force_next_golden, golden_ticket_arm_at FROM settings WHERE id = 1'
    )
    .get() as Settings;
}

export function updateSettings(partial: Partial<Settings>): Settings {
  const current = getSettings();
  const next = { ...current, ...partial };
  getDb()
    .prepare(
      `UPDATE settings SET
        golden_ticket_mode = @golden_ticket_mode,
        golden_ticket_probability = @golden_ticket_probability,
        force_next_golden = @force_next_golden,
        golden_ticket_arm_at = @golden_ticket_arm_at
       WHERE id = 1`
    )
    .run({
      ...next,
      golden_ticket_arm_at: next.golden_ticket_arm_at ?? null,
    });
  return getSettings();
}

export function resetGoldenTicketAward(): Settings {
  const database = getDb();
  database
    .prepare('UPDATE golden_ticket_award SET awarded = 0, session_id = NULL, awarded_at = NULL WHERE id = 1')
    .run();
  return updateSettings({
    golden_ticket_mode: 'OFF',
    force_next_golden: 0,
    golden_ticket_arm_at: null,
  });
}

export function scheduleGoldenTicketArm(armAt: Date): Settings {
  if (isGoldenTicketAwarded()) {
    throw new Error('Golden ticket already awarded; reset before scheduling');
  }
  if (armAt.getTime() <= Date.now()) {
    return updateSettings({ golden_ticket_mode: 'ARMED', golden_ticket_arm_at: null, force_next_golden: 0 });
  }
  return updateSettings({
    golden_ticket_mode: 'OFF',
    force_next_golden: 0,
    golden_ticket_arm_at: armAt.toISOString(),
  });
}

export function clearGoldenTicketSchedule(): Settings {
  return updateSettings({ golden_ticket_arm_at: null });
}

export function isGoldenTicketAwarded(): boolean {
  const row = getDb().prepare('SELECT awarded FROM golden_ticket_award WHERE id = 1').get() as { awarded: number };
  return row.awarded === 1;
}

export function markGoldenTicketAwarded(sessionId: string): void {
  const now = new Date().toISOString();
  const database = getDb();
  database.prepare('UPDATE golden_ticket_award SET awarded = 1, session_id = ?, awarded_at = ? WHERE id = 1').run(sessionId, now);
  database.prepare("UPDATE settings SET golden_ticket_mode = 'FIRED', force_next_golden = 0 WHERE id = 1").run();
}

export function getAllSessions(): SessionRow[] {
  return getDb().prepare('SELECT * FROM sessions ORDER BY created_at DESC').all() as SessionRow[];
}

export function deleteAllSessions(): number {
  const result = getDb().prepare('DELETE FROM sessions').run();
  return result.changes;
}

export function getSessionById(id: string): SessionRow | undefined {
  return getDb().prepare('SELECT * FROM sessions WHERE id = ?').get(id) as SessionRow | undefined;
}

export function codeExists(code: string): boolean {
  const row = getDb().prepare('SELECT 1 FROM sessions WHERE code = ?').get(code);
  return !!row;
}

const MAX_MESSAGE_LENGTH = 500;

export function setSessionMessage(id: string, message: string): boolean {
  const trimmed = message.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmed) return false;

  const result = getDb()
    .prepare(
      `UPDATE sessions SET message = @message
       WHERE id = @id AND (message IS NULL OR message = '')`
    )
    .run({ id, message: trimmed });

  return result.changes > 0;
}

export function insertSession(session: SessionRow): void {
  getDb()
    .prepare(
      `INSERT INTO sessions (id, created_at, code, is_golden_ticket, background_id, final_background_id, photo_filename, message)
       VALUES (@id, @created_at, @code, @is_golden_ticket, @background_id, @final_background_id, @photo_filename, @message)`
    )
    .run(session);
}

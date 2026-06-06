import { Router } from 'express';
import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { requireAdmin } from '../middleware/auth.js';
import { ADMIN_PASSWORD } from '../config.js';
import {
  getAllSessions,
  getSettings,
  isGoldenTicketAwarded,
  deleteAllSessions,
  resetGoldenTicketAward,
  scheduleGoldenTicketArm,
  clearGoldenTicketSchedule,
  updateSettings,
  type GoldenTicketMode,
} from '../db/index.js';
import { UPLOADS_DIR, getPublicBaseUrl, GOLDEN_TICKET_CODE } from '../config.js';

function adminSettingsPayload() {
  const settings = getSettings();
  const awarded = isGoldenTicketAwarded();
  let secondsUntilArm: number | null = null;
  if (settings.golden_ticket_arm_at) {
    secondsUntilArm = Math.max(
      0,
      Math.ceil((new Date(settings.golden_ticket_arm_at).getTime() - Date.now()) / 1000)
    );
  }
  return {
    ...settings,
    goldenTicketCode: GOLDEN_TICKET_CODE,
    goldenTicketAwarded: awarded,
    secondsUntilArm,
  };
}

export const adminRouter = Router();

adminRouter.post('/login', (req, res) => {
  const { password } = req.body as { password?: string };
  if (password === ADMIN_PASSWORD) {
    res.json({ token: ADMIN_PASSWORD });
    return;
  }
  res.status(401).json({ error: 'Invalid password' });
});

adminRouter.use(requireAdmin);

adminRouter.get('/settings', (_req, res) => {
  res.json(adminSettingsPayload());
});

adminRouter.put('/settings', (req, res) => {
  const { golden_ticket_mode, golden_ticket_probability } = req.body as {
    golden_ticket_mode?: GoldenTicketMode;
    golden_ticket_probability?: number;
  };

  const current = getSettings();

  if (isGoldenTicketAwarded() && golden_ticket_mode && golden_ticket_mode !== 'FIRED') {
    res.status(400).json({ error: 'Golden ticket already awarded; mode must stay FIRED' });
    return;
  }

  const updates: Parameters<typeof updateSettings>[0] = {};

  if (golden_ticket_mode !== undefined) {
    if (golden_ticket_mode === 'ARMED' && isGoldenTicketAwarded()) {
      res.status(400).json({ error: 'Cannot arm: golden ticket already awarded' });
      return;
    }
    updates.golden_ticket_mode = golden_ticket_mode;
  }

  if (golden_ticket_probability !== undefined) {
    const p = Math.max(0, Math.min(1, golden_ticket_probability));
    updates.golden_ticket_probability = p;
  }

  const next = updateSettings(updates);
  res.json(adminSettingsPayload());
});

adminRouter.post('/golden-ticket/arm', (_req, res) => {
  if (isGoldenTicketAwarded()) {
    res.status(400).json({ error: 'Golden ticket already awarded' });
    return;
  }
  const next = updateSettings({ golden_ticket_mode: 'ARMED' });
  res.json(adminSettingsPayload());
});

adminRouter.post('/golden-ticket/disarm', (_req, res) => {
  if (isGoldenTicketAwarded()) {
    res.status(400).json({ error: 'Golden ticket already awarded' });
    return;
  }
  updateSettings({ golden_ticket_mode: 'OFF', force_next_golden: 0, golden_ticket_arm_at: null });
  res.json(adminSettingsPayload());
});

adminRouter.post('/golden-ticket/force-next', (_req, res) => {
  if (isGoldenTicketAwarded()) {
    res.status(400).json({ error: 'Golden ticket already awarded' });
    return;
  }
  const next = updateSettings({ force_next_golden: 1, golden_ticket_mode: 'ARMED', golden_ticket_arm_at: null });
  res.json(adminSettingsPayload());
});

adminRouter.post('/golden-ticket/reset', (_req, res) => {
  resetGoldenTicketAward();
  res.json(adminSettingsPayload());
});

adminRouter.post('/golden-ticket/schedule', (req, res) => {
  try {
    const { delayMinutes } = req.body as { delayMinutes?: number };
    if (typeof delayMinutes !== 'number' || !Number.isFinite(delayMinutes) || delayMinutes <= 0) {
      res.status(400).json({ error: 'Provide delayMinutes (positive number)' });
      return;
    }
    scheduleGoldenTicketArm(new Date(Date.now() + delayMinutes * 60_000));
    res.json(adminSettingsPayload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not schedule' });
  }
});

adminRouter.post('/golden-ticket/cancel-schedule', (_req, res) => {
  clearGoldenTicketSchedule();
  res.json(adminSettingsPayload());
});

adminRouter.get('/sessions', (req, res) => {
  const baseUrl = getPublicBaseUrl(req);
  const sessions = getAllSessions().map((s) => ({
    id: s.id,
    createdAt: s.created_at,
    code: s.code,
    isGoldenTicket: s.is_golden_ticket === 1,
    backgroundId: s.background_id,
    finalBackgroundId: s.final_background_id,
    photoUrl: `${baseUrl}/photo/${s.id}`,
    imageUrl: `${baseUrl}/uploads/${s.photo_filename}`,
  }));
  res.json(sessions);
});

adminRouter.get('/sessions/:id/qr', async (req, res) => {
  const sessions = getAllSessions();
  const session = sessions.find((s) => s.id === req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const baseUrl = getPublicBaseUrl(req);
  const url = `${baseUrl}/photo/${session.id}`;
  const png = await QRCode.toBuffer(url, { width: 400, margin: 2 });
  res.type('image/png').send(png);
});

adminRouter.get('/download-all', (_req, res) => {
  const sessions = getAllSessions();
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="photobooth-photos.zip"');

  const archive = archiver('zip', { zlib: { level: 5 } });
  archive.on('error', (err) => {
    console.error(err);
    if (!res.headersSent) res.status(500).end();
  });
  archive.pipe(res);

  for (const session of sessions) {
    const filePath = path.join(UPLOADS_DIR, session.photo_filename);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: `${session.code}-${session.id}.png` });
    }
  }

  void archive.finalize();
});

adminRouter.post('/clear-storage', (_req, res) => {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    for (const name of fs.readdirSync(UPLOADS_DIR)) {
      const filePath = path.join(UPLOADS_DIR, name);
      if (fs.statSync(filePath).isFile()) fs.unlinkSync(filePath);
    }
    const deletedSessions = deleteAllSessions();
    resetGoldenTicketAward();
    res.json({ ok: true, deletedSessions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to clear storage' });
  }
});

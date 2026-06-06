import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import {
  getAllSessions,
  getSettings,
  getSessionById,
  insertSession,
  setSessionMessage,
  isGoldenTicketAwarded,
  markGoldenTicketAwarded,
  updateSettings,
} from '../db/index.js';
import { assignGiftCode } from '../services/codeGenerator.js';
import { UPLOADS_DIR, getPublicBaseUrl } from '../config.js';

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.png';
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image uploads allowed'));
  },
});

export const sessionsRouter = Router();

sessionsRouter.post('/complete', upload.single('photo'), (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Photo is required' });
      return;
    }

    const sessionId = uuidv4();
    const settings = getSettings();
    const alreadyAwarded = isGoldenTicketAwarded();

    const { code, isGoldenTicket } = assignGiftCode({
      forceGolden: settings.force_next_golden === 1,
      mode: settings.golden_ticket_mode,
      probability: settings.golden_ticket_probability,
      alreadyAwarded,
    });

    if (isGoldenTicket) {
      markGoldenTicketAwarded(sessionId);
    } else if (settings.force_next_golden === 1) {
      updateSettings({ force_next_golden: 0 });
    }

    const now = new Date().toISOString();
    insertSession({
      id: sessionId,
      created_at: now,
      code,
      is_golden_ticket: isGoldenTicket ? 1 : 0,
      background_id: (req.body.backgroundId as string) || null,
      final_background_id: (req.body.finalBackgroundId as string) || null,
      photo_filename: req.file.filename,
      message: null,
    });

    const baseUrl = getPublicBaseUrl(req);
    const photoUrl = `${baseUrl}/photo/${sessionId}`;

    res.json({
      sessionId,
      code,
      isGoldenTicket,
      photoUrl,
      downloadUrl: `${baseUrl}/api/photo/${sessionId}/download`,
      imageUrl: `${baseUrl}/uploads/${req.file.filename}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to complete session' });
  }
});

sessionsRouter.get('/', (req, res) => {
  const baseUrl = getPublicBaseUrl(req);
  const sessions = getAllSessions().map((session) => ({
    id: session.id,
    createdAt: session.created_at,
    imageUrl: `${baseUrl}/uploads/${session.photo_filename}`,
    photoUrl: `${baseUrl}/photo/${session.id}`,
  }));
  res.json(sessions);
});

sessionsRouter.post('/:id/message', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }

  const { message } = req.body as { message?: string };
  if (typeof message !== 'string') {
    res.status(400).json({ error: 'Message is required' });
    return;
  }

  if (session.message) {
    res.status(409).json({ error: 'Message already saved' });
    return;
  }

  const saved = setSessionMessage(session.id, message);
  if (!saved) {
    res.status(400).json({ error: 'Message cannot be empty' });
    return;
  }

  const updated = getSessionById(session.id)!;
  res.json({ message: updated.message });
});

sessionsRouter.get('/:id', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  const baseUrl = getPublicBaseUrl(req);
  const fromGallery = req.query.from === 'gallery';

  res.json({
    id: session.id,
    ...(fromGallery ? {} : { code: session.code }),
    message: session.message ?? null,
    canEditMessage: !fromGallery && !session.message,
    isGoldenTicket: session.is_golden_ticket === 1,
    createdAt: session.created_at,
    photoUrl: `${baseUrl}/photo/${session.id}`,
    imageUrl: `${baseUrl}/uploads/${session.photo_filename}`,
  });
});

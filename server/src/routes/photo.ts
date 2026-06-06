import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { getSessionById } from '../db/index.js';
import { UPLOADS_DIR } from '../config.js';

export const photoRouter = Router();

photoRouter.get('/:id/download', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const filePath = path.join(UPLOADS_DIR, session.photo_filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.download(filePath, `photobooth-${session.code}.png`);
});

photoRouter.get('/:id/image', (req, res) => {
  const session = getSessionById(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const filePath = path.join(UPLOADS_DIR, session.photo_filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.sendFile(filePath);
});

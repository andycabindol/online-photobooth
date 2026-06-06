import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { DATA_DIR, PORT, UPLOADS_DIR, resolvePublicBaseUrl } from './config.js';
import { getDb } from './db/index.js';
import { sessionsRouter } from './routes/sessions.js';
import { photoRouter } from './routes/photo.js';
import { adminRouter } from './routes/admin.js';
import { boothRouter } from './routes/booth.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

getDb();
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const app = express();
if (process.env.TRUST_PROXY === '1' || process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/api/sessions', sessionsRouter);
app.use('/api/photo', photoRouter);
app.use('/api/admin', adminRouter);
app.use('/api/booth', boothRouter);

app.get('/api/config/public-url', (_req, res) => {
  res.json({ publicBaseUrl: resolvePublicBaseUrl() });
});

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  const publicUrl = resolvePublicBaseUrl();
  console.log(`Photobooth server running on http://0.0.0.0:${PORT}`);
  console.log(`Public URL for QR codes: ${publicUrl}`);
});

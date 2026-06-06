import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getLanIPv4, isLocalHost } from './network.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

const serverRoot = path.join(__dirname, '..');

export const PORT = Number(process.env.PORT) || 3001;
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'grad2025';
export const GOLDEN_TICKET_CODE = '205';
export const DATA_DIR = process.env.DATA_DIR || path.join(serverRoot, 'data');
export const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(serverRoot, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'photobooth.db');

let cachedPublicBaseUrl: string | null = null;

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

/** Port phones should use: Vite (5173) in dev without a build, else API server. */
function publicPort(): number {
  if (fs.existsSync(CLIENT_DIST)) return PORT;
  return Number(process.env.CLIENT_PORT) || 5173;
}

function publicUrlFromRequest(req: {
  protocol: string;
  get: (h: string) => string | undefined;
}): string | null {
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!host) return null;
  const hostname = host.split(':')[0] ?? '';
  if (isLocalHost(hostname)) return null;
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0]!.trim();
  return stripTrailingSlash(`${proto}://${host}`);
}

function configuredPublicBaseUrl(): string | null {
  if (process.env.PUBLIC_BASE_URL?.trim()) {
    return stripTrailingSlash(process.env.PUBLIC_BASE_URL.trim());
  }
  if (process.env.RENDER_EXTERNAL_URL?.trim()) {
    return stripTrailingSlash(process.env.RENDER_EXTERNAL_URL.trim());
  }
  return null;
}

/** Resolved once at startup — never use localhost from the booth browser. */
export function resolvePublicBaseUrl(): string {
  if (cachedPublicBaseUrl) return cachedPublicBaseUrl;

  const configured = configuredPublicBaseUrl();
  if (configured) {
    cachedPublicBaseUrl = configured;
    return cachedPublicBaseUrl;
  }

  const lanIp = getLanIPv4();
  const port = publicPort();
  if (lanIp) {
    cachedPublicBaseUrl = `http://${lanIp}:${port}`;
    return cachedPublicBaseUrl;
  }

  cachedPublicBaseUrl = `http://localhost:${port}`;
  return cachedPublicBaseUrl;
}

export function getPublicBaseUrl(req?: {
  protocol: string;
  get: (h: string) => string | undefined;
}): string {
  const configured = configuredPublicBaseUrl();
  if (configured) return configured;

  if (req) {
    const fromRequest = publicUrlFromRequest(req);
    if (fromRequest) return fromRequest;
  }

  const lanIp = getLanIPv4();
  const port = publicPort();
  if (lanIp) return `http://${lanIp}:${port}`;

  return resolvePublicBaseUrl();
}

export function photoPageUrl(sessionId: string, req?: Parameters<typeof getPublicBaseUrl>[0]): string {
  return `${getPublicBaseUrl(req)}/photo/${sessionId}`;
}

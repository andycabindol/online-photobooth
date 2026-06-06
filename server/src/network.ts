import os from 'os';

/** First private IPv4 on the LAN (for QR codes when PUBLIC_BASE_URL is unset). */
export function getLanIPv4(): string | null {
  const candidates: string[] = [];

  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push(iface.address);
      }
    }
  }

  const preferred = candidates.find(
    (ip) => ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')
  );
  return preferred ?? candidates[0] ?? null;
}

export function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

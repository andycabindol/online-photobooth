const envBase = import.meta.env.VITE_PUBLIC_BASE_URL as string | undefined;

/** Ensure QR links are reachable from phones (not localhost). */
export function publicPhotoUrl(url: string): string {
  if (!url) return url;

  const override = envBase?.trim().replace(/\/$/, '');
  if (!override) return url;

  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return `${override}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    if (url.startsWith('/')) return `${override}${url}`;
  }

  return url;
}

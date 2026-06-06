const TOKEN_KEY = 'photobooth_admin_token';

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

async function adminFetch(path: string, init?: RequestInit) {
  const token = getAdminToken();
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error || 'Request failed');
  }
  return res.json();
}

export async function adminLogin(password: string) {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error('Invalid password');
  const data = (await res.json()) as { token: string };
  setAdminToken(data.token);
  return data;
}

export async function fetchAdminSettings() {
  return adminFetch('/settings');
}

export async function updateAdminSettings(body: {
  golden_ticket_mode?: string;
  golden_ticket_probability?: number;
}) {
  return adminFetch('/settings', { method: 'PUT', body: JSON.stringify(body) });
}

export async function armGoldenTicket() {
  return adminFetch('/golden-ticket/arm', { method: 'POST' });
}

export async function disarmGoldenTicket() {
  return adminFetch('/golden-ticket/disarm', { method: 'POST' });
}

export async function forceNextGoldenTicket() {
  return adminFetch('/golden-ticket/force-next', { method: 'POST' });
}

export async function resetGoldenTicket() {
  return adminFetch('/golden-ticket/reset', { method: 'POST' });
}

export async function scheduleGoldenTicket(delayMinutes: number) {
  return adminFetch('/golden-ticket/schedule', {
    method: 'POST',
    body: JSON.stringify({ delayMinutes }),
  });
}

export async function cancelGoldenTicketSchedule() {
  return adminFetch('/golden-ticket/cancel-schedule', { method: 'POST' });
}

export async function fetchSessions() {
  return adminFetch('/sessions');
}

export async function clearAllStorage() {
  return adminFetch('/clear-storage', { method: 'POST' });
}

export async function completeSession(formData: FormData) {
  const res = await fetch('/api/sessions/complete', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error || 'Upload failed');
  }
  return res.json();
}

export type BoothPhase = 'idle' | 'capturing' | 'results';

export async function setBoothPhase(phase: BoothPhase): Promise<void> {
  try {
    await fetch('/api/booth/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase }),
    });
  } catch {
    /* host UI falls back to polling */
  }
}

export async function sendBoothCommand(type: 'start' | 'reset'): Promise<void> {
  const res = await fetch('/api/booth/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type }),
  });
  if (!res.ok) throw new Error('Command failed');
}

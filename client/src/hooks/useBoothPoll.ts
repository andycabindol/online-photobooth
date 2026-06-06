import { useEffect, useRef } from 'react';

const POLL_MS = 400;

export interface BoothPollHandlers {
  onStart: () => void;
  onReset: () => void;
}

export function useBoothPoll(handlers: BoothPollHandlers) {
  const ackRef = useRef(0);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      try {
        const res = await fetch(`/api/booth/poll?ack=${ackRef.current}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { seq: number; command: { type: string } | null };
        if (!data.command || data.seq <= ackRef.current) return;

        ackRef.current = data.seq;
        if (data.command.type === 'start') {
          handlersRef.current.onStart();
        } else if (data.command.type === 'reset') {
          handlersRef.current.onReset();
        }

        void fetch('/api/booth/ack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seq: data.seq }),
        });
      } catch {
        /* retry on next poll */
      }
    };

    const id = window.setInterval(() => void tick(), POLL_MS);
    void tick();
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);
}

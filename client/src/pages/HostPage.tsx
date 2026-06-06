import { Link } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CODE_SCREEN_AUTO_RESET_SEC } from '../constants/layout';
import { useScrollablePage } from '../hooks/useScrollablePage';
import { sendBoothCommand, type BoothPhase } from '../utils/boothSessionStatus';

const POLL_MS = 400;
const COMMAND_LOCK_MS = 5000;

const HOST_PRIMARY_BTN =
  'flex aspect-square w-[min(88vw,22rem)] touch-manipulation items-center justify-center rounded-full bg-neutral-900 px-6 text-center text-2xl font-medium leading-tight text-white shadow-lg transition-transform active:scale-[0.97]';
const HOST_TEXT_BTN =
  'touch-manipulation text-base font-medium text-neutral-500 underline-offset-2 transition-opacity active:opacity-60';

interface CommandLock {
  command: 'start' | 'reset';
  displayPhase: BoothPhase;
  startedAt: number;
}

function shouldReleaseLock(lock: CommandLock, serverPhase: BoothPhase): boolean {
  if (lock.command === 'reset') return serverPhase === 'idle';
  return serverPhase === 'capturing';
}

export function HostPage() {
  useScrollablePage();
  const [phase, setPhase] = useState<BoothPhase>('idle');
  const [resultsTimerSec, setResultsTimerSec] = useState(CODE_SCREEN_AUTO_RESET_SEC);
  const [error, setError] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const commandLockRef = useRef<CommandLock | null>(null);

  const applyServerPhase = useCallback((serverPhase: BoothPhase) => {
    const lock = commandLockRef.current;
    if (lock) {
      const expired = Date.now() - lock.startedAt > COMMAND_LOCK_MS;
      if (!expired && !shouldReleaseLock(lock, serverPhase)) {
        setPhase(lock.displayPhase);
        return;
      }
      commandLockRef.current = null;
    }
    setPhase(serverPhase);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch('/api/booth/status');
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { phase: BoothPhase };
        applyServerPhase(data.phase ?? 'idle');
      } catch {
        /* ignore transient errors */
      }
    };

    void poll();
    const id = window.setInterval(() => void poll(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [applyServerPhase]);

  useEffect(() => {
    if (phase !== 'results') return;
    setResultsTimerSec(CODE_SCREEN_AUTO_RESET_SEC);
    const id = window.setInterval(() => {
      setResultsTimerSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const runCommand = async (type: 'start' | 'reset', optimisticPhase: BoothPhase) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setError(null);
    commandLockRef.current = {
      command: type,
      displayPhase: optimisticPhase,
      startedAt: Date.now(),
    };
    setPhase(optimisticPhase);
    try {
      await sendBoothCommand(type);
    } catch {
      commandLockRef.current = null;
      setError('Could not reach the booth. Check your connection.');
      try {
        const res = await fetch('/api/booth/status');
        if (res.ok) {
          const data = (await res.json()) as { phase: BoothPhase };
          applyServerPhase(data.phase ?? 'idle');
        }
      } catch {
        /* keep current phase */
      }
    } finally {
      sendingRef.current = false;
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white px-6 pb-16 pt-10">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6">
        {phase === 'idle' && (
          <>
            <button
              type="button"
              onClick={() => void runCommand('start', 'capturing')}
              className={`${HOST_PRIMARY_BTN} text-4xl`}
            >
              Start
            </button>
            <Link
              to="/photos"
              className="inline-flex items-center gap-1.5 text-base font-medium text-neutral-500 underline-offset-2 hover:underline"
            >
              View all photos
              <span aria-hidden>→</span>
            </Link>
          </>
        )}

        {phase === 'capturing' && (
          <div className="flex flex-col items-center gap-10">
            <p className="max-w-xs text-center text-2xl font-medium leading-snug text-neutral-800">
              Get ready for your photo!
            </p>
            <button
              type="button"
              onClick={() => void runCommand('reset', 'idle')}
              className={HOST_TEXT_BTN}
            >
              Cancel
            </button>
          </div>
        )}

        {phase === 'results' && (
          <div className="flex w-full max-w-sm flex-col items-center gap-6">
            <button
              type="button"
              onClick={() => void runCommand('start', 'capturing')}
              className={HOST_PRIMARY_BTN}
            >
              Take another photo
            </button>
            <button
              type="button"
              onClick={() => void runCommand('reset', 'idle')}
              className="touch-manipulation rounded-2xl border border-neutral-300 px-6 py-4 text-lg font-medium text-neutral-800 transition-transform active:scale-[0.98]"
            >
              Go back home ({resultsTimerSec}s)
            </button>
            <Link
              to="/photos"
              className="text-center text-base font-medium text-neutral-500 underline-offset-2 hover:underline"
            >
              View all photos →
            </Link>
          </div>
        )}

        {error && <p className="text-center text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  armGoldenTicket,
  cancelGoldenTicketSchedule,
  clearAdminToken,
  disarmGoldenTicket,
  fetchAdminSettings,
  forceNextGoldenTicket,
  getAdminToken,
  resetGoldenTicket,
  scheduleGoldenTicket,
  updateAdminSettings,
} from '../../api/client';

interface Settings {
  golden_ticket_mode: string;
  golden_ticket_probability: number;
  force_next_golden: number;
  golden_ticket_arm_at: string | null;
  goldenTicketCode: string;
  goldenTicketAwarded: boolean;
  secondsUntilArm: number | null;
}

function formatMinutesRemaining(totalSec: number): string {
  const minutes = Math.max(1, Math.ceil(totalSec / 60));
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

export function AdminSettings() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [probability, setProbability] = useState('1');
  const [delayMinutes, setDelayMinutes] = useState('30');
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const st = (await fetchAdminSettings()) as Settings;
    setSettings(st);
    setProbability(String(st.golden_ticket_probability * 100));
    setCountdownSec(st.secondsUntilArm);
  }, []);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/admin/login');
      return;
    }
    void load().catch(() => {
      clearAdminToken();
      navigate('/admin/login');
    });
  }, [navigate, load]);

  useEffect(() => {
    if (countdownSec === null || countdownSec <= 0) return;
    const id = window.setInterval(() => {
      setCountdownSec((s) => {
        if (s === null || s <= 1) {
          void load();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [countdownSec, load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-8 text-neutral-900">
      <div className="mx-auto max-w-md">
        <Link to="/admin" className="mb-6 inline-block text-base underline">
          Back
        </Link>
        <h1 className="mb-2 text-xl">Golden ticket</h1>
        <p className="mb-8 text-base text-neutral-500">
          Special code: <span className="font-medium text-neutral-900">{settings?.goldenTicketCode ?? '205'}</span>
        </p>

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        {settings && (
          <div className="space-y-8 text-base">
            <section className="rounded-xl border border-neutral-200 bg-white p-4">
              <h2 className="mb-3 font-medium">Status</h2>
              <p>Mode: {settings.golden_ticket_mode}</p>
              <p>Awarded: {settings.goldenTicketAwarded ? 'yes' : 'no'}</p>
              <p>
                Force next:{' '}
                <span
                  className={
                    settings.force_next_golden === 1
                      ? 'font-medium text-amber-700'
                      : 'text-neutral-600'
                  }
                >
                  {settings.force_next_golden === 1 ? 'enabled — next session wins' : 'off'}
                </span>
              </p>
              {countdownSec !== null && countdownSec > 0 && (
                <p className="mt-2 font-medium text-neutral-800">
                  Available in {formatMinutesRemaining(countdownSec)}
                </p>
              )}
              {settings.golden_ticket_arm_at && countdownSec === 0 && settings.golden_ticket_mode === 'OFF' && (
                <p className="mt-2 text-neutral-600">Scheduled time reached — arming…</p>
              )}
            </section>

            <section className="rounded-xl border border-neutral-200 bg-white p-4">
              <h2 className="mb-3 font-medium">Reset</h2>
              <p className="mb-3 text-neutral-600">
                Clears the awarded state so code {settings.goldenTicketCode} can be issued again. Use after testing
                or to run another golden ticket round.
              </p>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg border border-red-300 px-3 py-2 text-red-800 disabled:opacity-40"
                onClick={() => {
                  if (
                    !window.confirm(
                      `Reset golden ticket mode? Code ${settings.goldenTicketCode} will be available to win again.`
                    )
                  ) {
                    return;
                  }
                  void run(() => resetGoldenTicket());
                }}
              >
                Reset golden ticket
              </button>
            </section>

            <section className="rounded-xl border border-neutral-200 bg-white p-4">
              <h2 className="mb-3 font-medium">Timer</h2>
              <p className="mb-3 text-neutral-600">
                Golden ticket arms after this many minutes.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={delayMinutes}
                  onChange={(e) => setDelayMinutes(e.target.value)}
                  className="w-20 border border-neutral-300 px-3 py-2"
                />
                <span>minutes</span>
                <button
                  type="button"
                  disabled={busy || settings.goldenTicketAwarded}
                  className="rounded-lg border border-neutral-900 px-3 py-2 disabled:opacity-40"
                  onClick={() =>
                    void run(() => scheduleGoldenTicket(parseFloat(delayMinutes) || 0))
                  }
                >
                  Set timer
                </button>
              </div>
              {settings.golden_ticket_arm_at && (
                <button
                  type="button"
                  disabled={busy}
                  className="mt-3 text-sm underline"
                  onClick={() => void run(() => cancelGoldenTicketSchedule())}
                >
                  Cancel timer
                </button>
              )}
            </section>

            <section className="rounded-xl border border-neutral-200 bg-white p-4">
              <h2 className="mb-3 font-medium">Manual controls</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy || settings.goldenTicketAwarded}
                  className="rounded-lg border border-neutral-300 px-3 py-2 disabled:opacity-40"
                  onClick={() => void run(() => armGoldenTicket())}
                >
                  Arm now
                </button>
                <button
                  type="button"
                  disabled={busy || settings.goldenTicketAwarded}
                  className="rounded-lg border border-neutral-300 px-3 py-2 disabled:opacity-40"
                  onClick={() => void run(() => disarmGoldenTicket())}
                >
                  Off
                </button>
                <button
                  type="button"
                  disabled={busy || settings.goldenTicketAwarded}
                  className={
                    settings.force_next_golden === 1
                      ? 'rounded-lg border border-amber-600 bg-amber-50 px-3 py-2 font-medium text-amber-900 disabled:opacity-40'
                      : 'rounded-lg border border-neutral-300 px-3 py-2 disabled:opacity-40'
                  }
                  onClick={() => void run(() => forceNextGoldenTicket())}
                >
                  {settings.force_next_golden === 1 ? 'Force next (enabled)' : 'Force next'}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  value={probability}
                  onChange={(e) => setProbability(e.target.value)}
                  className="w-20 border border-neutral-300 px-3 py-2"
                />
                <span>%</span>
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-lg border border-neutral-900 px-3 py-2"
                  onClick={() =>
                    void run(() =>
                      updateAdminSettings({
                        golden_ticket_probability: parseFloat(probability) / 100,
                      })
                    )
                  }
                >
                  Save probability
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

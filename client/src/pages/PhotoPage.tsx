import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useScrollablePage } from '../hooks/useScrollablePage';

interface SessionInfo {
  code?: string;
  imageUrl: string;
  message: string | null;
  canEditMessage?: boolean;
}

interface PhotoPageProps {
  /** false when opened from the public gallery (no lockbox code). */
  showLockboxCode?: boolean;
}

export function PhotoPage({ showLockboxCode = true }: PhotoPageProps) {
  useScrollablePage();
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [savingMessage, setSavingMessage] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const query = showLockboxCode ? '' : '?from=gallery';
    void fetch(`/api/sessions/${id}${query}`)
      .then((r) => {
        if (!r.ok) throw new Error('Photo not found');
        return r.json();
      })
      .then((data: SessionInfo) => setSession(data))
      .catch(() => setError('Photo not found'));
  }, [id, showLockboxCode]);

  const handleSaveMessage = async () => {
    if (!id || !session?.canEditMessage || savingMessage) return;
    const text = draftMessage.trim();
    if (!text) {
      setMessageError('Please enter a message');
      return;
    }

    setSavingMessage(true);
    setMessageError(null);
    try {
      const res = await fetch(`/api/sessions/${id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Could not save message');
      }
      const { message } = (await res.json()) as { message: string };
      setSession((s) => (s ? { ...s, message, canEditMessage: false } : s));
      setDraftMessage('');
    } catch (e) {
      setMessageError(e instanceof Error ? e.message : 'Could not save message');
    } finally {
      setSavingMessage(false);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-lg text-neutral-600">
        {error}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-lg text-neutral-400">
        Loading…
      </div>
    );
  }

  const showMessageForm = session.canEditMessage;
  const showSavedMessage = !!session.message;

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      {!showLockboxCode && (
        <div className="px-4 pt-6">
          <Link
            to="/photos"
            className="inline-flex items-center gap-1.5 text-base font-medium text-neutral-500 underline-offset-2 hover:underline"
          >
            <span aria-hidden>←</span>
            Back
          </Link>
        </div>
      )}

      <div className={`flex flex-col items-center gap-6 p-4 ${showLockboxCode ? 'pt-6' : 'pt-2'}`}>
        <p className="max-w-md text-center text-base font-medium leading-snug text-black">
          Touch and hold the photo below,
          <br />
          then tap &ldquo;Save to Photos&rdquo;
        </p>
        <div className="rounded-2xl bg-white p-3 shadow-md">
          <img
            src={session.imageUrl}
            alt="Your photobooth strip"
            className="max-h-[min(85dvh,900px)] w-auto max-w-[min(92vw,28rem)] object-contain"
          />
        </div>
      </div>

      {(showMessageForm || showSavedMessage) && (
        <div className="mx-auto w-full max-w-md px-4 pb-6">
          {showMessageForm ? (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  id="guest-message"
                  type="text"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  maxLength={500}
                  placeholder="Send Andy a message!"
                  className="min-w-0 flex-1 rounded-2xl border border-neutral-300 px-4 py-3 text-base text-neutral-900"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveMessage()}
                  disabled={savingMessage}
                  className="shrink-0 rounded-2xl border border-neutral-900 bg-neutral-900 px-5 py-3 text-base font-medium text-white disabled:opacity-40"
                >
                  {savingMessage ? 'Submitting…' : 'Submit'}
                </button>
              </div>
              {messageError && <p className="text-sm text-red-600">{messageError}</p>}
            </div>
          ) : (
            <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-base text-neutral-900">
              {session.message}
            </p>
          )}
        </div>
      )}

      {showLockboxCode && session.code && (
        <div className="px-4 pb-6 text-center">
          <p className="text-base font-medium leading-snug text-neutral-700">
            Use this code for the lockbox:
          </p>
          <p className="mt-2 text-5xl font-medium tracking-widest text-neutral-900">
            {session.code}
          </p>
        </div>
      )}

      {showLockboxCode && (
        <footer className="mt-auto px-4 pb-16 pt-8 text-center">
          <Link
            to="/photos"
            className="inline-block rounded-2xl border border-neutral-900 px-8 py-3 text-xl font-medium text-neutral-900"
          >
            View all photos
          </Link>
        </footer>
      )}
    </div>
  );
}

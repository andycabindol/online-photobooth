import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  clearAdminToken,
  fetchAdminSettings,
  fetchSessions,
  getAdminToken,
} from '../../api/client';

interface Session {
  id: string;
  createdAt: string;
  code: string;
  isGoldenTicket: boolean;
  photoUrl: string;
}

interface Settings {
  golden_ticket_mode: string;
  golden_ticket_probability: number;
  goldenTicketAwarded: boolean;
}

export function AdminDashboard() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/admin/login');
      return;
    }
    void load();
  }, [navigate]);

  async function load() {
    try {
      const [s, st] = await Promise.all([fetchSessions(), fetchAdminSettings()]);
      setSessions(s as Session[]);
      setSettings(st as Settings);
    } catch {
      clearAdminToken();
      navigate('/admin/login');
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-8 text-neutral-900">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-xl">Admin</h1>
          <div className="flex gap-4 text-base">
            <Link to="/admin/settings" className="underline">
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                const token = getAdminToken();
                if (!token) return;
                fetch('/api/admin/download-all', {
                  headers: { Authorization: `Bearer ${token}` },
                })
                  .then((r) => r.blob())
                  .then((blob) => {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'photos.zip';
                    a.click();
                  });
              }}
            >
              Download all
            </button>
            <button type="button" onClick={() => { clearAdminToken(); navigate('/admin/login'); }}>
              Logout
            </button>
          </div>
        </div>

        {settings && (
          <p className="mb-6 text-base text-neutral-500">
            Golden ticket: {settings.golden_ticket_mode} · {(settings.golden_ticket_probability * 100).toFixed(1)}% ·
            awarded: {settings.goldenTicketAwarded ? 'yes' : 'no'}
          </p>
        )}

        <table className="w-full border border-neutral-200 text-base">
          <thead>
            <tr className="border-b border-neutral-200 bg-white">
              <th className="p-3 text-left font-medium">Time</th>
              <th className="p-3 text-left font-medium">Code</th>
              <th className="p-3 text-left font-medium">Link</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-b border-neutral-100">
                <td className="p-3">{new Date(s.createdAt).toLocaleString()}</td>
                <td className="p-3 font-medium">{s.code}</td>
                <td className="p-3">
                  <a href={s.photoUrl} className="underline">
                    View
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

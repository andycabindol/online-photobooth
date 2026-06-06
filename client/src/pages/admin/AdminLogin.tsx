import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../../api/client';

export function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminLogin(password);
      navigate('/admin');
    } catch {
      setError('Invalid password');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-8">
      <form onSubmit={handleSubmit} className="w-full max-w-sm border border-neutral-200 bg-white p-8">
        <h1 className="mb-6 text-xl">Admin</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full border border-neutral-300 px-3 py-2 text-base"
          autoFocus
        />
        {error && <p className="mb-4 text-base text-red-600">{error}</p>}
        <button type="submit" className="w-full rounded-lg border border-neutral-900 py-2 text-base">
          Sign in
        </button>
      </form>
    </div>
  );
}

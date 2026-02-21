import { useState } from 'react';
import useGameStore from '../store/gameStore';

function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const setAuth = useGameStore((s) => s.setAuth);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const body =
      mode === 'login'
        ? { email, password }
        : { email, password, displayName: displayName.trim() };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        setLoading(false);
        return;
      }

      // Save to localStorage and store
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('authUser', JSON.stringify(data.user));
      setAuth(data.token, data.user);
    } catch {
      setError('Network error. Is the server running?');
    }

    setLoading(false);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <h1 className="font-display text-gold text-5xl md:text-6xl mb-4 text-center tracking-wide">
        Dungeon Helper
      </h1>
      <p className="text-parchment-dark text-sm mb-10">
        {mode === 'login' ? 'Sign in to continue your quest' : 'Create your adventurer profile'}
      </p>

      <div className="panel p-8 w-full max-w-sm">
        {/* Toggle */}
        <div className="flex mb-6 border border-parchment-dark/30 rounded overflow-hidden">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`flex-1 py-2 text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-gold/20 text-gold'
                : 'text-parchment-dark hover:text-parchment'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`flex-1 py-2 text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-gold/20 text-gold'
                : 'text-parchment-dark hover:text-parchment'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="bg-hp-red/20 border border-hp-red/50 rounded p-3 mb-4 text-parchment text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'register' && (
            <>
              <label className="text-parchment text-sm font-semibold">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Gandalf the Grey"
                required
                className="w-full"
              />
            </>
          )}

          <label className="text-parchment text-sm font-semibold">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="hero@example.com"
            required
            className="w-full"
          />

          <label className="text-parchment text-sm font-semibold">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'At least 4 characters' : 'Your password'}
            required
            minLength={mode === 'register' ? 4 : undefined}
            className="w-full"
          />

          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
            {loading ? 'Loading...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;

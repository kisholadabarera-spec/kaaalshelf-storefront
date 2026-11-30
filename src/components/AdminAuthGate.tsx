import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Lock, ShieldAlert, ArrowLeft, KeyRound, Mail } from 'lucide-react';
import type { SiteSettings } from '../types.ts';

interface AdminAuthGateProps {
  settings: SiteSettings;
  onAuthenticated: (token: string, adminEmail: string) => void;
  onBackToStorefront: () => void;
}

interface AuthStatus {
  requiresSetup: boolean;
  envLocked: boolean;
  adminEmailHint: string;
}

export function AdminAuthGate({
  settings,
  onAuthenticated,
  onBackToStorefront,
}: AdminAuthGateProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [email, setEmail] = useState(settings.alertEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d: AuthStatus) => {
        setStatus(d);
        if (d.adminEmailHint) setEmail(d.adminEmailHint);
      })
      .catch(() => {
        setStatus({ requiresSetup: false, envLocked: false, adminEmailHint: settings.alertEmail });
      });
  }, [settings.alertEmail]);

  async function handleSetup(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Setup failed');
      onAuthenticated(data.token, data.adminEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete setup');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unauthorized login attempt');
      onAuthenticated(data.token, data.adminEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-hero p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 animate-blob rounded-full bg-[#E5A93B]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 animate-blob rounded-full bg-[#3BB5A8]/25 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="relative z-10 w-full max-w-md rounded-3xl border border-white/25 bg-[#0F2429]/80 p-6 sm:p-8 text-[#ECF9F8] backdrop-blur-2xl shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-[#ECF9F8] hover:bg-white/20 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {settings.brandName}</span>
          </button>

          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#E5A93B] bg-white/15">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt={settings.brandName}
                className="h-full w-full object-cover"
              />
            ) : (
              <Lock className="h-4 w-4 text-[#E5A93B]" />
            )}
          </div>
        </div>

        {!status ? (
          <div className="py-10 text-center text-xs text-[#ECF9F8]/75">
            Checking admin security status...
          </div>
        ) : status.requiresSetup ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#E5A93B]">
                First-Time Owner Setup
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold">
                Claim {settings.brandName} Admin Access
              </h1>
              <p className="mt-1.5 text-xs text-[#ECF9F8]/80 leading-relaxed">
                Set the owner Gmail and private password. Once claimed, unauthorized login attempts will immediately trigger a Gmail security alert.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#ECF9F8]/90 mb-1">
                Owner Admin Gmail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3BB5A8]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/10 pl-9 pr-3 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#ECF9F8]/90 mb-1">
                Create Admin Password (min 6 chars)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3BB5A8]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter private admin password"
                  className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/10 pl-9 pr-3 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#ECF9F8]/90 mb-1">
                Confirm Admin Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/10 px-3.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93B] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-2xl border border-red-400/40 bg-red-500/20 p-3 text-xs text-red-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-full bg-gold text-sm font-bold text-[#2E2009] shadow-gold hover:scale-[1.01] transition cursor-pointer"
            >
              {busy ? 'Securing Admin Account...' : 'Lock & Enter Admin Console'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#E5A93B]">
                Admin Only Access
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold">
                Sign in to {settings.brandName}
              </h1>
              <p className="mt-1.5 text-xs text-[#ECF9F8]/80 leading-relaxed">
                Protected console. Any failed or unauthorized login attempt alerts the Admin Gmail automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#ECF9F8]/90 mb-1">
                Admin Gmail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com"
                className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/10 px-3.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#ECF9F8]/90 mb-1">
                Admin Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/10 px-3.5 text-sm text-white placeholder:text-white/50 focus:border-[#E5A93B] focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-2xl border border-red-400/50 bg-red-500/25 p-3 text-xs text-red-100">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-300 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-full bg-gold text-sm font-bold text-[#2E2009] shadow-gold hover:scale-[1.01] transition cursor-pointer"
            >
              {busy ? 'Verifying...' : 'Sign In as Admin'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}

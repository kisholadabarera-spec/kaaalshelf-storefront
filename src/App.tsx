/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import type { AppDatabase, PublicBootstrap } from './types.ts';
import { Storefront } from './components/Storefront.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AdminAuthGate } from './components/AdminAuthGate.tsx';

function isAdminLocation(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin';
}

export default function App() {
  const [publicData, setPublicData] = useState<PublicBootstrap | null>(null);
  const [adminData, setAdminData] = useState<AppDatabase | null>(null);
  const [adminToken, setAdminToken] = useState<string>('');
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'storefront' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : 'storefront'
  );

  useEffect(() => {
    const syncRoute = () => {
      setViewMode(isAdminLocation() ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const fetchPublic = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Failed to load storefront data');
      const data = (await res.json()) as PublicBootstrap;
      setPublicData(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server');
    }
  }, []);

  const fetchAdmin = useCallback(
    async (tokenOverride?: string) => {
      const tok = tokenOverride ?? adminToken;
      if (!tok) return;
      try {
        const res = await fetch('/api/admin/bootstrap', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (res.status === 401) {
          setAdminToken('');
          setAdminData(null);
          return;
        }
        if (!res.ok) throw new Error('Failed to load admin console');
        const data = (await res.json()) as AppDatabase;
        setAdminData(data);
        setPublicData({ settings: data.settings, catalog: data.catalog });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load admin data');
      }
    },
    [adminToken]
  );

  useEffect(() => {
    void fetchPublic();
  }, [fetchPublic]);

  // Real-time Server-Sent Events subscription
  useEffect(() => {
    const es = new EventSource('/api/events');
    es.onmessage = () => {
      void fetchPublic();
      if (adminToken) {
        void fetchAdmin(adminToken);
      }
    };
    return () => {
      es.close();
    };
  }, [fetchPublic, fetchAdmin, adminToken]);

  useEffect(() => {
    if (publicData?.settings?.brandName) {
      document.title = `${publicData.settings.brandName} — UK Commercial Shelving & Shopfitting`;
    }
  }, [publicData?.settings?.brandName]);

  function switchView(mode: 'storefront' | 'admin') {
    setViewMode(mode);
    if (mode === 'admin') {
      window.history.pushState(null, '', '/admin');
    } else {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  function handleAdminAuthenticated(token: string, email: string) {
    setAdminToken(token);
    setAdminEmail(email);
    void fetchAdmin(token);
  }

  function handleAdminLogout() {
    setAdminToken('');
    setAdminData(null);
    switchView('storefront');
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <h1 className="font-display text-lg font-bold text-slate-900">
            Connection Issue
          </h1>
          <p className="text-xs text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => void fetchPublic()}
            className="min-h-[42px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!publicData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-44 w-full animate-pulse rounded-2xl bg-slate-200" />
          <div className="grid grid-cols-2 gap-4">
            <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'admin') {
    if (!adminToken || !adminData) {
      return (
        <AdminAuthGate
          settings={publicData.settings}
          onAuthenticated={handleAdminAuthenticated}
          onBackToStorefront={() => switchView('storefront')}
        />
      );
    }

    return (
      <AdminDashboard
        adminToken={adminToken}
        adminEmail={adminEmail}
        db={adminData}
        onRefresh={() => fetchAdmin(adminToken)}
        onSwitchToStorefront={() => switchView('storefront')}
        onLogout={handleAdminLogout}
      />
    );
  }

  return (
    <Storefront
      settings={publicData.settings}
      catalog={publicData.catalog}
      onInquirySubmitted={fetchPublic}
    />
  );
}

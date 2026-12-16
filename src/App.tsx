import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  CloudOff,
  FileCheck2,
  Home,
  LogOut,
  Package,
  Palette,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { db } from './db/database';
import { logoutSession, restoreSession } from './services/authService';
import {
  getAllowedMainTabs,
  isOfflineFieldRole,
  type MainTabId,
  ROLE_COLORS,
  ROLE_LABELS,
} from './services/rbacService';
import { processSyncQueue } from './services/syncService';
import type { UserAccount } from './types';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { OrdersAndQcView } from './components/OrdersAndQcView';
import { BatchesAndLegalityView } from './components/BatchesAndLegalityView';
import { DesignCatalogView } from './components/DesignCatalogView';
import { GovernanceAndMoreView } from './components/GovernanceAndMoreView';

const ALL_NAV_ITEMS: {
  id: MainTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'orders', label: 'Pesanan', icon: Package },
  { id: 'batches', label: 'Bahan', icon: FileCheck2 },
  { id: 'designs', label: 'Desain', icon: Palette },
  { id: 'more', label: 'Lainnya', icon: BarChart3 },
];

export default function App() {
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activeUser, setActiveUser] = useState<UserAccount | null>(null);
  const [activeTab, setActiveTab] = useState<MainTabId>('home');
  const [targetSubtab, setTargetSubtab] = useState<string | undefined>(undefined);
  const [navNonce, setNavNonce] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [serverReachable, setServerReachable] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const isOffline = !browserOnline || !serverReachable;

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Reading / scroll progress bar matching editorial CSS reference
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) {
        setScrollPct(0);
      } else {
        setScrollPct(Math.min(100, Math.round((window.scrollY / max) * 100)));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Bootstrap authenticated session (hydrates IndexedDB from SQLite when online)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const { user, serverReachable: reachable } = await restoreSession();
      if (!mounted) return;
      setActiveUser(user);
      setServerReachable(reachable);
      setBootstrapping(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Network listeners for automatic offline sync flush
  useEffect(() => {
    if (!activeUser) return;
    const handleOnline = async () => {
      setBrowserOnline(true);
      const res = await processSyncQueue(activeUser);
      setServerReachable(res.reachable);
      if (res.synced > 0) {
        showToast(`Koneksi kembali online. ${res.synced} transaksi tersinkron ke server.`);
      } else if (res.conflicts > 0) {
        showToast(`Koneksi online, namun terdapat ${res.conflicts} konflik sinkronisasi.`);
      }
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      showToast('Koneksi terputus. Perubahan akan disimpan di penyimpanan lokal.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [activeUser, showToast]);

  const pendingSyncCount =
    useLiveQuery(() => db.sync_queue.where('status').equals('PENDING').count(), []) ?? 0;

  const visibleNavItems = useMemo(() => {
    if (!activeUser) return [];
    const allowed = new Set(getAllowedMainTabs(activeUser.role));
    return ALL_NAV_ITEMS.filter((item) => allowed.has(item.id)).map((item) => {
      if (item.id === 'more') {
        if (activeUser.role === 'PERAJIN') return { ...item, label: 'Bengkel & HPP' };
        if (activeUser.role === 'EKSPORTIR') return { ...item, label: 'Bengkel' };
        if (activeUser.role === 'DESAINER') return { ...item, label: 'Log Akses IP' };
        if (activeUser.role === 'PEMASOK') return { ...item, label: 'Sync Offline' };
        if (activeUser.role === 'VERIFIER' || activeUser.role === 'DINAS')
          return { ...item, label: 'MOV & Audit' };
        return { ...item, label: 'Tata Kelola' };
      }
      if (item.id === 'batches' && activeUser.role === 'DINAS') {
        return { ...item, label: 'Klinik & Bahan' };
      }
      if (item.id === 'batches' && activeUser.role === 'VERIFIER') {
        return { ...item, label: 'Verifikasi' };
      }
      return item;
    });
  }, [activeUser]);

  const handleSyncNow = useCallback(async () => {
    if (!activeUser) return;
    if (!browserOnline) {
      showToast('Perangkat sedang offline. Sambungkan internet untuk sinkronisasi.');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await processSyncQueue(activeUser);
      setServerReachable(res.reachable);
      if (!res.reachable) {
        showToast('Server belum dapat dijangkau. Data tetap aman di perangkat.');
      } else if (res.conflicts > 0) {
        showToast(`${res.synced} tersinkron, ${res.conflicts} konflik perlu ditinjau.`);
      } else if (res.synced > 0) {
        showToast(`Sinkronisasi selesai (${res.synced} transaksi terkirim ke server).`);
      } else {
        showToast('Data perangkat sudah mutakhir dengan server.');
      }
    } finally {
      setIsSyncing(false);
    }
  }, [activeUser, browserOnline, showToast]);

  const handleNavigate = (tab: string, subtab?: string) => {
    if (!activeUser) return;
    const allowed = getAllowedMainTabs(activeUser.role);
    if (allowed.includes(tab as MainTabId)) {
      setActiveTab(tab as MainTabId);
      setTargetSubtab(subtab);
      setNavNonce((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLoggedIn = (user: UserAccount) => {
    setActiveUser(user);
    setServerReachable(true);
    setActiveTab('home');
    setTargetSubtab(undefined);
    showToast(`Selamat datang, ${user.name}.`);
  };

  const handleLogout = async () => {
    setShowAccountMenu(false);
    await logoutSession();
    setActiveUser(null);
    setActiveTab('home');
    setTargetSubtab(undefined);
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F9F4EA] p-6 text-center">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border-[1.5px] border-[#605F4B] bg-[#605F4B] font-display text-lg font-bold text-[#F9F4EA] shadow-[3px_3px_0_#C47457]">
          KE
          <span className="absolute -top-1 -right-1 h-3 w-3 animate-ping rounded-full bg-[#C47457]" />
        </div>
        <h1 className="mt-5 font-display text-lg font-bold text-[#454436]">
          Memuat KriyaEkspor...
        </h1>
        <p className="mt-1 font-mono text-[11px] tracking-wider text-[#7B7865] uppercase">
          Memeriksa sesi &amp; penyimpanan lokal
        </p>
      </div>
    );
  }

  if (!activeUser) {
    return <LoginView onLoggedIn={handleLoggedIn} />;
  }

  const activeNavLabel = visibleNavItems.find((n) => n.id === activeTab)?.label ?? 'Beranda';

  return (
    <div className="relative min-h-screen bg-[#F9F4EA] pb-28 text-[#454436] md:flex md:pb-0">
      {/* Top terracotta scroll progress rail */}
      <div
        className="coral-progress-rail"
        style={{ width: `${Math.max(scrollPct, 0)}%` }}
        aria-hidden="true"
      />

      {/* Architectural vertical guide lines (desktop) */}
      <div className="editorial-grid-lines hidden md:block" aria-hidden="true">
        <span className="gl-1" />
        <span className="gl-2" />
        <span className="gl-3" />
        <span className="gl-4" />
        <span className="gl-5" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="relative z-20 hidden w-64 shrink-0 flex-col border-r-[1.5px] border-[#605F4B] bg-[#FFFDF9] md:sticky md:top-0 md:flex md:h-screen">
        <div className="border-b-[1.5px] border-[#605F4B] bg-[#605F4B] p-5 text-[#F9F4EA]">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDAD85]/60 bg-[#F9F4EA] font-display text-sm font-bold text-[#454436] shadow-[2.5px_2.5px_0_#C47457]">
              KE
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#C47457]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold tracking-tight text-[#F9F4EA]">
                Kriya<span className="text-[#CDAD85]">Ekspor</span>
              </h1>
              <p className="truncate font-mono text-[10px] tracking-wider text-[#F9F4EA]/75 uppercase">
                {ROLE_LABELS[activeUser.role]}
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 pt-4 pb-1">
          <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#9C9E80] uppercase">
            NAVIGASI PORTAL
          </p>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-2">
          {visibleNavItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => handleNavigate(id)}
                className={`group flex w-full items-center justify-between rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  active
                    ? 'border-[#605F4B] bg-[#605F4B] text-[#F9F4EA] shadow-[2.5px_2.5px_0_#C47457]'
                    : 'border-transparent text-[#454436] hover:border-[#605F4B] hover:bg-[#F6E6DF]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-[#CDAD85]' : 'text-[#7B7865] group-hover:text-[#C47457]'
                    }`}
                  />
                  <span>{label}</span>
                </span>
                {active && <span className="h-2 w-2 rounded-full bg-[#C47457]" />}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Organization Strip */}
        <div className="mx-3 mb-3 rounded-xl border-[1.5px] border-dashed border-[#605F4B]/40 bg-[#F3ECDF] p-3">
          <p className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#7B7865] uppercase">
            UNIT AKTIF
          </p>
          <p className="mt-0.5 truncate text-xs font-bold text-[#454436]">
            {activeUser.organization}
          </p>
          <p className="text-[11px] text-[#7B7865]">Sentra {activeUser.location}</p>
        </div>

        <div className="border-t-[1.5px] border-[#605F4B]/20 p-3">
          <button
            onClick={handleLogout}
            className="btn-outline w-full py-2 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b-[1.5px] border-[#605F4B] bg-[#FFFDF9]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2.5 md:hidden">
              <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-[#605F4B] bg-[#605F4B] font-display text-xs font-bold text-[#F9F4EA] shadow-[2px_2px_0_#C47457]">
                KE
              </div>
              <div className="leading-tight">
                <span className="block font-display text-sm font-bold text-[#454436]">
                  Kriya<span className="text-[#C47457]">Ekspor</span>
                </span>
                <span className="block font-mono text-[10px] text-[#7B7865]">
                  {activeUser.location}
                </span>
              </div>
            </div>

            {/* Desktop Page Header */}
            <div className="hidden items-center gap-2.5 md:flex">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C47457]" />
              <span className="font-display text-base font-bold text-[#454436]">
                {activeNavLabel}
              </span>
              <span className="rounded-full border border-[#605F4B]/35 bg-[#F3ECDF] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#605F4B] uppercase">
                {activeUser.location}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSyncNow}
                disabled={isSyncing}
                title="Sinkronkan data dengan server"
                className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1.5 text-[11px] font-bold transition ${
                  isOffline
                    ? 'border-[#C47457] bg-[#F6E6DF] text-[#454436]'
                    : 'border-[#605F4B] bg-[#FFFDF9] text-[#454436] hover:bg-[#605F4B] hover:text-[#F9F4EA]'
                }`}
              >
                {isSyncing ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#C47457]" />
                ) : isOffline ? (
                  <WifiOff className="h-3.5 w-3.5 text-[#C47457]" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-[#5B634B]" />
                )}
                <span className="hidden sm:inline">
                  {isSyncing ? 'Menyinkronkan...' : isOffline ? 'Offline' : 'Terhubung'}
                </span>
                {isOfflineFieldRole(activeUser.role) && pendingSyncCount > 0 && (
                  <span className="rounded-full bg-[#C47457] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#FFFDF9]">
                    {pendingSyncCount}
                  </span>
                )}
              </button>

              {/* Profile & Logout Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowAccountMenu((v) => !v)}
                  className="flex items-center gap-2 rounded-full border-[1.5px] border-[#605F4B] bg-[#FFFDF9] py-1 pr-2.5 pl-1.5 text-left transition hover:shadow-[2px_2px_0_#CDAD85]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#605F4B] font-mono text-[10px] font-bold text-[#F9F4EA]">
                    {activeUser.avatar_initials}
                  </span>
                  <div className="hidden leading-tight sm:block">
                    <span className="block max-w-[125px] truncate text-[11px] font-bold text-[#454436]">
                      {activeUser.name}
                    </span>
                    <span className="block font-mono text-[9px] font-bold tracking-wide text-[#C47457] uppercase">
                      {ROLE_LABELS[activeUser.role]}
                    </span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#605F4B]" />
                </button>

                {showAccountMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowAccountMenu(false)} />
                    <div className="sketch-card absolute right-0 z-50 mt-2 w-68 overflow-hidden">
                      <div className="space-y-1.5 border-b-[1.5px] border-[#605F4B] bg-[#F3ECDF] p-4">
                        <p className="font-display text-sm font-bold text-[#454436]">
                          {activeUser.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#7B7865]">{activeUser.email}</p>
                        <span
                          className={`inline-block rounded-full border-[1.5px] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            ROLE_COLORS[activeUser.role]
                          }`}
                        >
                          {ROLE_LABELS[activeUser.role]}
                        </span>
                        <p className="pt-1 text-[11px] font-medium text-[#605F4B]">
                          {activeUser.organization} · {activeUser.location}
                        </p>
                      </div>
                      <div className="bg-[#FFFDF9] p-2.5">
                        <button
                          onClick={handleLogout}
                          className="btn-outline w-full py-2 text-xs"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Keluar dari Akun
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {isOffline && (
            <div className="flex items-center justify-center gap-2 border-t border-[#605F4B] bg-[#C47457] px-3 py-1.5 text-[11px] font-bold text-[#FFFDF9]">
              <CloudOff className="h-3.5 w-3.5" />
              <span>
                Mode Offline — Perubahan disimpan di perangkat ({pendingSyncCount} menunggu
                sinkronisasi)
              </span>
            </div>
          )}

          {!isOffline && isOfflineFieldRole(activeUser.role) && pendingSyncCount > 0 && (
            <div className="flex items-center justify-center gap-2 border-t border-[#605F4B] bg-[#605F4B] px-3 py-1.5 text-[11px] font-bold text-[#F9F4EA]">
              <span>{pendingSyncCount} perubahan lokal belum terkirim ke server</span>
              <button
                onClick={handleSyncNow}
                className="inline-flex items-center gap-1 rounded-full bg-[#C47457] px-2.5 py-0.5 text-[10px] font-bold text-[#FFFDF9] transition hover:bg-[#F9F4EA] hover:text-[#454436]"
              >
                <RefreshCw className="h-3 w-3" /> Sinkronkan
              </button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 py-5 pb-28 sm:px-6 sm:py-6 md:pb-8">
          {activeTab === 'home' && (
            <HomeView
              user={activeUser}
              isOffline={isOffline}
              pendingSyncCount={pendingSyncCount}
              onSyncNow={handleSyncNow}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersAndQcView
              key={`orders-${navNonce}`}
              user={activeUser}
              isOffline={isOffline}
              initialSubtab={targetSubtab}
              onNotify={showToast}
            />
          )}

          {activeTab === 'batches' && (
            <BatchesAndLegalityView
              key={`batches-${navNonce}`}
              user={activeUser}
              isOffline={isOffline}
              initialSubtab={targetSubtab}
              onNotify={showToast}
            />
          )}

          {activeTab === 'designs' && (
            <DesignCatalogView user={activeUser} onNotify={showToast} />
          )}

          {activeTab === 'more' && (
            <GovernanceAndMoreView
              key={`more-${navNonce}`}
              user={activeUser}
              isOffline={isOffline}
              initialSubtab={targetSubtab}
              onSyncNow={handleSyncNow}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="safe-bottom fixed right-0 bottom-0 left-0 z-30 border-t-[1.5px] border-[#605F4B] bg-[#FFFDF9]/98 backdrop-blur-sm md:hidden">
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${visibleNavItems.length}, minmax(0, 1fr))` }}
        >
          {visibleNavItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => handleNavigate(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition ${
                  active ? 'text-[#454436]' : 'text-[#7B7865]'
                }`}
              >
                <div
                  className={`rounded-full border-[1.5px] px-3 py-1 transition ${
                    active
                      ? 'border-[#605F4B] bg-[#C47457] text-[#FFFDF9] shadow-[1.5px_1.5px_0_#CDAD85]'
                      : 'border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div className="fixed right-3 bottom-22 left-3 z-50 mx-auto max-w-md md:bottom-5">
          <div className="flex items-center gap-2.5 rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] px-4 py-3 text-xs font-semibold text-[#F9F4EA] shadow-[3px_3px_0_#C47457]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CDAD85]" />
            <span className="flex-1">{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

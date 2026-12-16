import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  CloudOff,
  FileCheck2,
  Home,
  Package,
  Palette,
  RefreshCw,
  Shield,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { db, resetDatabaseToSeed, seedDatabaseIfNeeded } from './db/database';
import { DEMO_ACCOUNTS } from './db/seedData';
import { ROLE_COLORS, ROLE_LABELS } from './services/rbacService';
import { processSyncQueue } from './services/syncService';
import type { UserAccount } from './types';
import { HomeView } from './components/HomeView';
import { OrdersAndQcView } from './components/OrdersAndQcView';
import { BatchesAndLegalityView } from './components/BatchesAndLegalityView';
import { DesignCatalogView } from './components/DesignCatalogView';
import { GovernanceAndMoreView } from './components/GovernanceAndMoreView';
import { DemoGuideModal } from './components/DemoGuideModal';

type MainTab = 'home' | 'orders' | 'batches' | 'designs' | 'more';

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'orders', label: 'Pesanan', icon: Package },
  { id: 'batches', label: 'Bahan', icon: FileCheck2 },
  { id: 'designs', label: 'Desain', icon: Palette },
  { id: 'more', label: 'Tata Kelola', icon: BarChart3 },
];

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [activeUser, setActiveUser] = useState<UserAccount>(DEMO_ACCOUNTS[0]);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [targetSubtab, setTargetSubtab] = useState<string | undefined>(undefined);
  const [navNonce, setNavNonce] = useState(0);

  // Offline state: real navigator.onLine OR manual simulation toggle
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const isOffline = !browserOnline || simulatedOffline;

  // UI Overlays
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showDemoGuide, setShowDemoGuide] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  // Initialize IndexedDB seed data
  useEffect(() => {
    seedDatabaseIfNeeded().then(() => setDbReady(true));
  }, []);

  // Listen to real browser online/offline events (Airplane Mode on Mobile)
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      showToast('Koneksi perangkat kembali ONLINE.');
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      showToast('Perangkat masuk mode OFFLINE. Data disimpan di IndexedDB lokal.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  const pendingSyncCount =
    useLiveQuery(() => db.sync_queue.where('status').equals('PENDING').count(), []) ?? 0;

  const handleSyncNow = useCallback(async () => {
    if (isOffline) {
      showToast('Masih offline. Matikan Mode Pesawat / Simulasi Offline untuk menyinkronkan.');
      return;
    }
    const count = await processSyncQueue(activeUser);
    if (count > 0) {
      showToast(`Auto-Sync berhasil! ${count} transaksi offline tersinkronisasi (0 konflik).`);
    } else {
      showToast('Semua data sudah sinkron.');
    }
  }, [isOffline, activeUser, showToast]);

  // Automatically flush offline outbox when returning online
  const prevOfflineRef = useRef(isOffline);
  useEffect(() => {
    if (prevOfflineRef.current && !isOffline && pendingSyncCount > 0) {
      handleSyncNow();
    }
    prevOfflineRef.current = isOffline;
  }, [isOffline, pendingSyncCount, handleSyncNow]);

  const handleNavigate = (tab: string, subtab?: string) => {
    if (tab === 'home' || tab === 'orders' || tab === 'batches' || tab === 'designs' || tab === 'more') {
      setActiveTab(tab);
      setTargetSubtab(subtab);
      setNavNonce((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectRole = (account: UserAccount) => {
    setActiveUser(account);
    setShowRoleMenu(false);
    showToast(`Beralih peran ke ${account.name} (${ROLE_LABELS[account.role]}).`);
  };

  const handleJumpScenario = (account: UserAccount, tab: string, subtab?: string) => {
    setActiveUser(account);
    handleNavigate(tab, subtab);
    showToast(`Skenario dibuka sebagai ${account.name} (${ROLE_LABELS[account.role]}).`);
  };

  const handleResetSeed = async () => {
    await resetDatabaseToSeed();
    setSimulatedOffline(false);
    setActiveUser(DEMO_ACCOUNTS[0]);
    handleNavigate('home');
    showToast('Database lokal direset ke Data Awal (Seed Pilot Jepara/Yogyakarta/Bali).');
  };

  if (!dbReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-900 text-amber-400 shadow-lg">
          <Shield className="h-7 w-7 animate-pulse" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-stone-900">Menyiapkan KriyaEkspor PWA...</h1>
        <p className="mt-1 text-xs text-stone-500">
          Memuat IndexedDB offline &amp; data awal pilot 3 wilayah
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100/80 pb-20 md:flex md:pb-0">
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-stone-200 bg-white md:sticky md:top-0 md:flex md:h-screen">
        <div className="border-b border-stone-200 bg-emerald-950 p-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 font-black text-emerald-950">
              KE
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight">KriyaEkspor</h1>
              <p className="text-[11px] text-emerald-200">Offline-First Export PWA</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => handleNavigate(id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeTab === id
                  ? 'bg-emerald-900 text-white shadow-2xs'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="space-y-2 border-t border-stone-200 p-3">
          <button
            onClick={() => setShowDemoGuide(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-stone-950 shadow-2xs hover:bg-amber-300"
          >
            <BookOpenCheck className="h-4 w-4" />
            Panduan Demo 6 Skenario
          </button>
          <p className="text-center text-[10px] text-stone-400">
            Pilot: Jepara · Yogyakarta · Bali
          </p>
        </div>
      </aside>

      {/* ================= MAIN CONTENT WRAPPER ================= */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2 md:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-900 text-xs font-black text-amber-400">
                KE
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-extrabold text-stone-900">KriyaEkspor</span>
                <span className="block text-[10px] text-stone-500">PWA Offline-First</span>
              </div>
            </div>

            {/* Desktop Page Indicator */}
            <div className="hidden items-center gap-2 md:flex">
              <span className="text-sm font-bold text-stone-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                {activeUser.location}
              </span>
            </div>

            {/* Right Controls: Offline Toggle, Demo Guide (mobile), Role Switcher */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Online / Offline Toggle Button */}
              <button
                onClick={() => {
                  if (!browserOnline) {
                    showToast('Browser dalam mode offline nyata (Airplane Mode).');
                    return;
                  }
                  setSimulatedOffline((prev) => {
                    const next = !prev;
                    showToast(
                      next
                        ? 'Simulasi Offline AKTIF — transaksi baru masuk Outbox IndexedDB.'
                        : 'Simulasi Offline DIMATIKAN — kembali Online.'
                    );
                    return next;
                  });
                }}
                title="Klik untuk menguji mode offline (Simulasi Sinyal Lemah)"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  isOffline
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {isOffline ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-amber-700" />
                    <span>Offline</span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="hidden sm:inline">Online</span>
                  </>
                )}
                {pendingSyncCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-amber-600 px-1.5 py-0.2 text-[10px] text-white">
                    {pendingSyncCount}
                  </span>
                )}
              </button>

              {/* Demo Guide Button (Mobile) */}
              <button
                onClick={() => setShowDemoGuide(true)}
                title="Panduan Demo 6 Skenario"
                className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-stone-950 hover:bg-amber-300 md:hidden"
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                <span>Demo</span>
              </button>

              {/* Quick Actor / Role Switcher */}
              <div className="relative">
                <button
                  onClick={() => setShowRoleMenu((v) => !v)}
                  className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-50 py-1 pr-2.5 pl-1.5 text-left transition hover:border-emerald-500 hover:bg-white"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-900 text-[10px] font-bold text-white">
                    {activeUser.avatar_initials}
                  </span>
                  <div className="hidden leading-tight sm:block">
                    <span className="block max-w-[115px] truncate text-[11px] font-bold text-stone-900">
                      {activeUser.name}
                    </span>
                    <span className="block text-[9px] font-semibold text-emerald-800">
                      {ROLE_LABELS[activeUser.role]}
                    </span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-stone-500" />
                </button>

                {showRoleMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowRoleMenu(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
                      <div className="border-b border-stone-100 bg-stone-50 px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                          <Users className="h-3.5 w-3.5 text-emerald-700" />
                          Ganti Aktor Demo (7 Peran RBAC)
                        </div>
                        <p className="text-[10px] text-stone-500">
                          Uji hak akses &amp; isolasi data antar-aktor secara instan
                        </p>
                      </div>
                      <div className="max-h-80 divide-y divide-stone-100 overflow-y-auto">
                        {DEMO_ACCOUNTS.map((acc) => {
                          const selected = acc.id === activeUser.id;
                          return (
                            <button
                              key={acc.id}
                              onClick={() => handleSelectRole(acc)}
                              className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition hover:bg-emerald-50/70 ${
                                selected ? 'bg-emerald-50' : ''
                              }`}
                            >
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-[11px] font-bold text-white">
                                {acc.avatar_initials}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate text-xs font-bold text-stone-900">
                                    {acc.name}
                                  </span>
                                  {selected && (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                                  )}
                                </div>
                                <span
                                  className={`mt-0.5 inline-block rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${
                                    ROLE_COLORS[acc.role]
                                  }`}
                                >
                                  {ROLE_LABELS[acc.role]}
                                </span>
                                <p className="mt-0.5 truncate text-[10px] text-stone-500">
                                  {acc.organization} ({acc.location})
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Offline Status Strip */}
          {isOffline && (
            <div className="flex items-center justify-center gap-2 bg-amber-500 px-3 py-1 text-[11px] font-bold text-stone-950">
              <CloudOff className="h-3.5 w-3.5" />
              <span>
                Mode Offline Aktif — Perubahan disimpan aman di IndexedDB ({pendingSyncCount} antre
                sync)
              </span>
            </div>
          )}

          {/* Pending Sync Strip when back online */}
          {!isOffline && pendingSyncCount > 0 && (
            <div className="flex items-center justify-center gap-2 bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white">
              <span>{pendingSyncCount} data offline siap disinkronkan</span>
              <button
                onClick={handleSyncNow}
                className="inline-flex items-center gap-1 rounded bg-white/20 px-2 py-0.5 font-bold hover:bg-white/30"
              >
                <RefreshCw className="h-3 w-3" /> Sync
              </button>
            </div>
          )}
        </header>

        {/* Main Scrollable Content */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-4 sm:px-5">
          {activeTab === 'home' && (
            <HomeView
              user={activeUser}
              isOffline={isOffline}
              pendingSyncCount={pendingSyncCount}
              onSyncNow={handleSyncNow}
              onNavigate={handleNavigate}
              onOpenDemoGuide={() => setShowDemoGuide(true)}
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

      {/* ================= MOBILE BOTTOM NAVIGATION ================= */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-200 bg-white/95 backdrop-blur-sm md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => handleNavigate(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  active ? 'text-emerald-900' : 'text-stone-500'
                }`}
              >
                <div
                  className={`rounded-full px-3 py-1 transition ${
                    active ? 'bg-emerald-100 text-emerald-900' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================= TOAST NOTIFICATION ================= */}
      {toast && (
        <div className="fixed right-3 bottom-20 left-3 z-50 mx-auto max-w-md md:bottom-5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-950 px-4 py-3 text-xs font-medium text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
            <span className="flex-1">{toast}</span>
          </div>
        </div>
      )}

      {/* ================= DEMO GUIDE MODAL ================= */}
      {showDemoGuide && (
        <DemoGuideModal
          onClose={() => setShowDemoGuide(false)}
          onJumpScenario={handleJumpScenario}
          onResetSeed={handleResetSeed}
        />
      )}
    </div>
  );
}

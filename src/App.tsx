import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  Lock,
  RefreshCw,
  Settings,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { HistoryList } from './components/HistoryList';
import { ProgressChart } from './components/ProgressChart';
import { QuickLogCard } from './components/QuickLogCard';
import { SettingsDialog } from './components/SettingsDialog';
import { SyncUnlockDialog } from './components/SyncUnlockDialog';
import { computeStats } from './lib/stats';
import { loadData, payloadsEqual, saveData } from './lib/storage';
import {
  clearUnlockedConfig,
  loadUnlockedConfig,
  saveUnlockedConfig,
  syncWithGitHub,
  type SyncState,
} from './lib/sync';
import { SYNC_VAULT } from './syncVault';
import type { FocusType, JuggleEntry, StoragePayload, SyncConfig } from './types';

export default function App() {
  const [data, setData] = useState<StoragePayload>(() => loadData());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(() => loadUnlockedConfig());
  const [syncState, setSyncState] = useState<SyncState>(() => {
    if (loadUnlockedConfig()) return { status: 'syncing' };
    return SYNC_VAULT ? { status: 'locked' } : { status: 'unconfigured' };
  });

  const dataRef = useRef(data);
  dataRef.current = data;

  const syncInFlightRef = useRef(false);
  const pendingResyncRef = useRef(false);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const runSync = useCallback(async (config: SyncConfig) => {
    if (!navigator.onLine) {
      setSyncState((prev) => ({
        status: 'error',
        message: 'Offline — saved locally and will sync when back online.',
        lastSyncedAt: 'lastSyncedAt' in prev ? prev.lastSyncedAt : undefined,
      }));
      return;
    }

    if (syncInFlightRef.current) {
      pendingResyncRef.current = true;
      return;
    }

    syncInFlightRef.current = true;
    setSyncState((prev) => ({
      status: 'syncing',
      lastSyncedAt: 'lastSyncedAt' in prev ? prev.lastSyncedAt : undefined,
    }));

    try {
      const { merged } = await syncWithGitHub(config, dataRef.current);
      if (!payloadsEqual(merged, dataRef.current)) {
        dataRef.current = merged;
        setData(merged);
      }
      setSyncState({
        status: 'synced',
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (err) {
      setSyncState((prev) => ({
        status: 'error',
        message: err instanceof Error ? err.message : 'Sync failed — saved locally.',
        lastSyncedAt: 'lastSyncedAt' in prev ? prev.lastSyncedAt : undefined,
      }));
    } finally {
      syncInFlightRef.current = false;
      if (pendingResyncRef.current) {
        pendingResyncRef.current = false;
        void runSync(config);
      }
    }
  }, []);

  // Sync on initial load once unlocked, and automatically retry when coming back online
  useEffect(() => {
    if (!syncConfig) return;
    void runSync(syncConfig);

    const onOnline = () => void runSync(syncConfig);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [syncConfig, runSync]);

  // Debounced background sync after local changes
  const scheduleSync = useCallback(() => {
    if (!syncConfig) return;
    window.setTimeout(() => {
      void runSync(syncConfig);
    }, 500);
  }, [syncConfig, runSync]);

  const stats = useMemo(() => computeStats(data.entries), [data.entries]);

  const goalPct =
    data.goal > 0 ? Math.min(100, Math.round((stats.allTimePR / data.goal) * 100)) : 0;

  const handleLog = ({
    count,
    focus,
    note,
  }: {
    count: number;
    focus: FocusType;
    note: string;
  }) => {
    const newEntry: JuggleEntry = {
      id: crypto.randomUUID(),
      count,
      focus,
      note,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
    }));
    scheduleSync();
  };

  const handleDelete = (id: string) => {
    const deletedAt = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
      deletedIds: {
        ...(prev.deletedIds ?? {}),
        [id]: deletedAt,
      },
    }));
    scheduleSync();
  };

  const handleUpdateGoal = (goal: number) => {
    setData((prev) => ({
      ...prev,
      goal,
      goalUpdatedAt: new Date().toISOString(),
    }));
    scheduleSync();
  };

  const handleImportData = (payload: StoragePayload) => {
    setData(payload);
    scheduleSync();
  };

  const handleClearAll = () => {
    const deletedAt = new Date().toISOString();
    setData((prev) => {
      const deletedIds = { ...(prev.deletedIds ?? {}) };
      for (const entry of prev.entries) {
        deletedIds[entry.id] = deletedAt;
      }
      return {
        ...prev,
        entries: [],
        deletedIds,
      };
    });
    scheduleSync();
  };

  const handleUnlock = (config: SyncConfig, rememberOnDevice: boolean) => {
    saveUnlockedConfig(config, rememberOnDevice);
    setSyncConfig(config);
  };

  const handleLock = () => {
    clearUnlockedConfig();
    setSyncConfig(null);
    setSyncState(SYNC_VAULT ? { status: 'locked' } : { status: 'unconfigured' });
  };

  const renderSyncPill = () => {
    if (syncState.status === 'locked') {
      return (
        <button
          type="button"
          onClick={() => setSyncModalOpen(true)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Unlock Sync
        </button>
      );
    }

    if (syncState.status === 'syncing') {
      return (
        <button
          type="button"
          onClick={() => setSyncModalOpen(true)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Syncing
        </button>
      );
    }

    if (syncState.status === 'synced') {
      return (
        <button
          type="button"
          onClick={() => setSyncModalOpen(true)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-emerald-700/70 px-3 py-1.5 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-400/30 hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Synced
        </button>
      );
    }

    if (syncState.status === 'error') {
      return (
        <button
          type="button"
          onClick={() => setSyncModalOpen(true)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-100 ring-1 ring-amber-300/40 hover:bg-amber-400/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
          Saved Local
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setSyncModalOpen(true)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-50 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
        Sync
      </button>
    );
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-10 border-b border-emerald-700/20 bg-emerald-600 text-white shadow-xs">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="./icon.svg"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg shadow-xs"
            />
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">JuggleLog</h1>
              <p className="text-xs text-emerald-100">Soccer Juggling Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {renderSyncPill()}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings and backup"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-emerald-50 hover:bg-emerald-700/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-md space-y-4 px-4 py-4 pb-10">
        {/* Stat Summary Strip */}
        <section aria-label="Summary metrics" className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              All-Time PR
            </div>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {stats.allTimePR}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.totalSets} total {stats.totalSets === 1 ? 'set' : 'sets'}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Zap className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Today Best
            </div>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {stats.todayBest}
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {stats.todayTouches} touches
            </p>
          </div>

          <div className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
              Streak
            </div>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {stats.practiceStreakDays}
              <span className="ml-0.5 text-sm font-medium text-slate-400">d</span>
            </p>
            <p className="text-[11px] text-slate-400">{stats.todaySets} today</p>
          </div>
        </section>

        {/* Compact Goal Progress Bar */}
        <section
          aria-label="Target goal progress"
          className="rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80"
        >
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Target className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Goal: {data.goal} touches
            </span>
            <span className="font-semibold tabular-nums text-emerald-700">
              {stats.allTimePR >= data.goal ? 'Goal reached!' : `${goalPct}%`}
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={Math.min(stats.allTimePR, data.goal)}
            aria-valuemin={0}
            aria-valuemax={data.goal}
            aria-label="Progress toward target juggling goal"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </section>

        {/* Sideline Quick Logger */}
        <QuickLogCard currentPR={stats.allTimePR} onLog={handleLog} />

        {/* Trend Visualization */}
        <ProgressChart
          recentSets={stats.recentSetPoints}
          dailyBest={stats.dailyBestPoints}
          goal={data.goal}
        />

        {/* Session Log History */}
        <HistoryList
          entries={data.entries}
          allTimePR={stats.allTimePR}
          onDelete={handleDelete}
        />
      </main>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        data={data}
        onUpdateGoal={handleUpdateGoal}
        onImportData={handleImportData}
        onClearAll={handleClearAll}
      />

      <SyncUnlockDialog
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        syncConfig={syncConfig}
        syncState={syncState}
        onUnlock={handleUnlock}
        onLock={handleLock}
        onSyncNow={() => {
          if (syncConfig) void runSync(syncConfig);
        }}
      />
    </div>
  );
}

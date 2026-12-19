import { useId, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Cloud, Eye, EyeOff, Lock, RefreshCw, Unlock } from 'lucide-react';
import { decryptVault } from '../lib/crypto';
import type { SyncState } from '../lib/sync';
import { SYNC_VAULT } from '../syncVault';
import type { SyncConfig } from '../types';
import { ModalDialog } from './ModalDialog';

interface SyncUnlockDialogProps {
  open: boolean;
  onClose: () => void;
  syncConfig: SyncConfig | null;
  syncState: SyncState;
  onUnlock: (config: SyncConfig, rememberOnDevice: boolean) => void;
  onLock: () => void;
  onSyncNow: () => void;
}

export function SyncUnlockDialog({
  open,
  onClose,
  syncConfig,
  syncState,
  onUnlock,
  onLock,
  onSyncNow,
}: SyncUnlockDialogProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState('');

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const passwordId = useId();
  const errorId = useId();
  const rememberId = useId();

  const handleClose = () => {
    setPassword('');
    setShowPassword(false);
    setError('');
    onClose();
  };

  const handleUnlockSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!SYNC_VAULT) return;

    if (!password) {
      setError('Enter your password to unlock private repo sync.');
      passwordInputRef.current?.focus();
      return;
    }

    setUnlocking(true);
    setError('');
    try {
      const config = await decryptVault(SYNC_VAULT, password);
      onUnlock(config, remember);
      setPassword('');
      setShowPassword(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect password.');
      passwordInputRef.current?.focus();
    } finally {
      setUnlocking(false);
    }
  };

  const title = syncConfig
    ? 'Private Repo Sync'
    : SYNC_VAULT
      ? 'Unlock Sync'
      : 'Connect Private Repo Sync';

  return (
    <ModalDialog open={open} onClose={handleClose} title={title}>
      {/* Case 1: Already unlocked */}
      {syncConfig ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 p-3.5 ring-1 ring-emerald-200/80">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Connected to {syncConfig.owner}/{syncConfig.repo}
            </div>
            <p className="mt-1 text-xs text-emerald-800/90">
              Saves locally on your phone first (offline-safe), then automatically syncs with{' '}
              <code className="rounded bg-emerald-100 px-1 py-0.5">{syncConfig.path}</code>.
            </p>
            {syncState.status === 'synced' && (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                Last synced at{' '}
                {new Intl.DateTimeFormat(undefined, {
                  hour: 'numeric',
                  minute: '2-digit',
                }).format(new Date(syncState.lastSyncedAt))}
              </p>
            )}
            {syncState.status === 'error' && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
                {syncState.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncState.status === 'syncing'}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <RefreshCw
                className={`h-4 w-4 ${syncState.status === 'syncing' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {syncState.status === 'syncing' ? 'Syncing…' : 'Sync Now'}
            </button>

            <button
              type="button"
              onClick={() => {
                onLock();
                handleClose();
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Lock Device
            </button>
          </div>
        </div>
      ) : SYNC_VAULT ? (
        /* Case 2: Encrypted vault is present -> simple password unlock */
        <form onSubmit={handleUnlockSubmit} noValidate className="space-y-4">
          <p className="text-sm text-slate-600">
            Enter your password to sync this phone with{' '}
            <strong className="text-slate-900">{SYNC_VAULT.repoHint}</strong>. Your sets are always
            saved locally first even when offline.
          </p>

          <div>
            <label htmlFor={passwordId} className="mb-1.5 block text-sm font-medium text-slate-700">
              Sync Password
            </label>
            <div className="relative flex items-center">
              <input
                ref={passwordInputRef}
                id={passwordId}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                autoFocus
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? errorId : undefined}
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-12 text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p id={errorId} role="alert" className="mt-1.5 text-sm font-medium text-rose-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <input
              id={rememberId}
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            <label htmlFor={rememberId} className="text-sm text-slate-700">
              Keep unlocked on this phone
            </label>
          </div>

          <button
            type="submit"
            disabled={unlocking}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Unlock className="h-4 w-4" aria-hidden="true" />
            {unlocking ? 'Unlocking…' : 'Unlock & Sync'}
          </button>
        </form>
      ) : (
        /* Case 3: Vault not configured yet (local-only mode) */
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80">
            <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="text-sm text-slate-600">
              <p className="font-semibold text-slate-900">Currently in local-only mode</p>
              <p className="mt-1">
                Everything works offline on this phone right now. To enable password-unlocked sync
                to a private GitHub repo:
              </p>
            </div>
          </div>

          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>
              Create a private GitHub repo (e.g.{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                Sephrael/SoccerJuggleData
              </code>
              ) initialized with a README.
            </li>
            <li>
              Create a fine-grained GitHub token with <strong>Contents: Read and write</strong>{' '}
              access scoped only to that private data repo.
            </li>
            <li>
              Run{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                npm run setup-sync
              </code>{' '}
              locally to encrypt the token with your chosen password, then commit and push{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">src/syncVault.ts</code>.
            </li>
          </ol>

          <button
            type="button"
            onClick={handleClose}
            className="min-h-11 w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Got it
          </button>
        </div>
      )}
    </ModalDialog>
  );
}

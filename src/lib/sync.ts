import type { StoragePayload, SyncConfig } from '../types';
import { DEFAULT_DATA, mergePayloads, parsePayload, payloadsEqual } from './storage';

const SESSION_CONFIG_KEY = 'jugglelog_sync_session_v1';

export type SyncState =
  | { status: 'unconfigured' }
  | { status: 'locked' }
  | { status: 'syncing'; lastSyncedAt?: string }
  | { status: 'synced'; lastSyncedAt: string }
  | { status: 'error'; message: string; lastSyncedAt?: string };

export function loadUnlockedConfig(): SyncConfig | null {
  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = store.getItem(SESSION_CONFIG_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<SyncConfig>;
      if (parsed.owner && parsed.repo && parsed.token) {
        return {
          owner: parsed.owner,
          repo: parsed.repo,
          branch: parsed.branch || 'main',
          path: parsed.path || 'juggling-data.json',
          token: parsed.token,
        };
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

export function saveUnlockedConfig(config: SyncConfig, rememberOnDevice: boolean): void {
  clearUnlockedConfig();
  try {
    const target = rememberOnDevice ? window.localStorage : window.sessionStorage;
    target.setItem(SESSION_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function clearUnlockedConfig(): void {
  try {
    window.localStorage.removeItem(SESSION_CONFIG_KEY);
    window.sessionStorage.removeItem(SESSION_CONFIG_KEY);
  } catch {
    // ignore
  }
}

function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64ToUtf8(base64: string): string {
  const binary = atob(base64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface RemoteFile {
  sha: string | null;
  payload: StoragePayload;
}

async function fetchRemoteFile(config: SyncConfig): Promise<RemoteFile> {
  const encodedPath = config.path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${encodedPath}?ref=${encodeURIComponent(config.branch)}`;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    cache: 'no-store',
  });

  if (res.status === 404) {
    return { sha: null, payload: DEFAULT_DATA };
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error('GitHub rejected the sync token. Check token permissions or re-run setup.');
  }

  if (!res.ok) {
    throw new Error(`Could not read private repo (${res.status}).`);
  }

  const body = (await res.json()) as { sha?: string; content?: string };
  if (!body.content) {
    return { sha: body.sha ?? null, payload: DEFAULT_DATA };
  }

  const decoded = decodeBase64ToUtf8(body.content);
  return {
    sha: body.sha ?? null,
    payload: parsePayload(decoded),
  };
}

async function writeRemoteFile(
  config: SyncConfig,
  payload: StoragePayload,
  sha: string | null
): Promise<Response> {
  const encodedPath = config.path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${encodedPath}`;

  const content = encodeUtf8ToBase64(`${JSON.stringify(payload, null, 2)}\n`);

  return fetch(url, {
    method: 'PUT',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      message: `Sync juggling log (${payload.entries.length} sets)`,
      content,
      branch: config.branch,
      ...(sha ? { sha } : {}),
    }),
  });
}

/**
 * Performs a two-way merge sync between localStorage data and the private GitHub repo.
 * Automatically retries once on HTTP 409 SHA conflicts.
 */
export async function syncWithGitHub(
  config: SyncConfig,
  localData: StoragePayload
): Promise<{ merged: StoragePayload; pushed: boolean }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const remote = await fetchRemoteFile(config);
    const merged = mergePayloads(localData, remote.payload);

    // Avoid unnecessary commits if remote already matches merged data
    if (remote.sha !== null && payloadsEqual(merged, remote.payload)) {
      return { merged, pushed: false };
    }

    // Avoid creating an empty file when there's nothing to push yet
    if (remote.sha === null && merged.entries.length === 0) {
      return { merged, pushed: false };
    }

    const putRes = await writeRemoteFile(config, merged, remote.sha);
    if (putRes.status === 409 && attempt === 0) {
      continue; // Re-fetch latest SHA and re-merge
    }

    if (putRes.status === 401 || putRes.status === 403) {
      throw new Error('Token lacks write access to the private repo.');
    }

    if (!putRes.ok) {
      throw new Error(`Could not save to private repo (${putRes.status}).`);
    }

    return { merged, pushed: true };
  }

  throw new Error('Sync conflict persisted. Tap sync to retry.');
}

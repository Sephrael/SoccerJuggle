import type { FocusType, JuggleEntry, StoragePayload } from '../types';

const STORAGE_KEY = 'jugglelog_v1';
const VALID_FOCUS: ReadonlySet<string> = new Set<FocusType>([
  'any',
  'right',
  'left',
  'alternating',
  'thighs',
]);

export const DEFAULT_DATA: StoragePayload = {
  version: 1,
  goal: 25,
  entries: [],
  deletedIds: {},
};

export function loadData(): StoragePayload {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    return parsePayload(raw);
  } catch {
    return DEFAULT_DATA;
  }
}

export function saveData(payload: StoragePayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted/private browsing contexts
  }
}

export function parsePayload(jsonText: string): StoragePayload {
  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must contain a JSON object.');
  }

  const obj = parsed as Record<string, unknown>;
  const rawEntries = Array.isArray(obj.entries) ? obj.entries : [];

  const entries: JuggleEntry[] = [];
  for (const item of rawEntries) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const count = Number(rec.count);
    const createdAt = typeof rec.createdAt === 'string' ? rec.createdAt : new Date().toISOString();
    const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id : crypto.randomUUID();
    const focus: FocusType =
      typeof rec.focus === 'string' && VALID_FOCUS.has(rec.focus)
        ? (rec.focus as FocusType)
        : 'any';
    const note = typeof rec.note === 'string' ? rec.note.slice(0, 140) : '';

    if (Number.isFinite(count) && count >= 1 && !Number.isNaN(Date.parse(createdAt))) {
      entries.push({
        id,
        count: Math.round(count),
        focus,
        note,
        createdAt,
      });
    }
  }

  entries.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const rawGoal = Number(obj.goal);
  const goal = Number.isFinite(rawGoal) && rawGoal >= 1 ? Math.round(rawGoal) : DEFAULT_DATA.goal;
  const goalUpdatedAt =
    typeof obj.goalUpdatedAt === 'string' && !Number.isNaN(Date.parse(obj.goalUpdatedAt))
      ? obj.goalUpdatedAt
      : undefined;

  const deletedIds: Record<string, string> = {};
  if (obj.deletedIds && typeof obj.deletedIds === 'object' && !Array.isArray(obj.deletedIds)) {
    for (const [k, v] of Object.entries(obj.deletedIds as Record<string, unknown>)) {
      if (typeof v === 'string' && !Number.isNaN(Date.parse(v))) {
        deletedIds[k] = v;
      }
    }
  }

  return {
    version: 1,
    goal,
    ...(goalUpdatedAt ? { goalUpdatedAt } : {}),
    entries,
    deletedIds,
  };
}

/**
 * Conflict-free merge between local and remote payloads:
 * - Unions deletion tombstones so deleted sets stay deleted across devices
 * - Unions entries by ID, dropping tombstoned entries
 * - Picks the most recently updated goal value
 */
export function mergePayloads(local: StoragePayload, remote: StoragePayload): StoragePayload {
  const deletedIds: Record<string, string> = {
    ...(remote.deletedIds ?? {}),
  };

  for (const [id, ts] of Object.entries(local.deletedIds ?? {})) {
    if (!deletedIds[id] || Date.parse(ts) > Date.parse(deletedIds[id])) {
      deletedIds[id] = ts;
    }
  }

  const entryMap = new Map<string, JuggleEntry>();
  for (const entry of [...remote.entries, ...local.entries]) {
    if (deletedIds[entry.id]) continue;
    if (!entryMap.has(entry.id)) {
      entryMap.set(entry.id, entry);
    }
  }

  const entries = Array.from(entryMap.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );

  const localGoalTs = local.goalUpdatedAt ? Date.parse(local.goalUpdatedAt) : 0;
  const remoteGoalTs = remote.goalUpdatedAt ? Date.parse(remote.goalUpdatedAt) : 0;
  const useRemoteGoal = remoteGoalTs > localGoalTs;

  const goal = useRemoteGoal ? remote.goal : local.goal;
  const goalUpdatedAt = useRemoteGoal
    ? remote.goalUpdatedAt
    : local.goalUpdatedAt ?? remote.goalUpdatedAt;

  return {
    version: 1,
    goal,
    ...(goalUpdatedAt ? { goalUpdatedAt } : {}),
    entries,
    deletedIds,
  };
}

export function payloadsEqual(a: StoragePayload, b: StoragePayload): boolean {
  if (a.goal !== b.goal) return false;
  if ((a.goalUpdatedAt ?? '') !== (b.goalUpdatedAt ?? '')) return false;
  if (a.entries.length !== b.entries.length) return false;

  for (let i = 0; i < a.entries.length; i += 1) {
    const x = a.entries[i];
    const y = b.entries[i];
    if (
      x.id !== y.id ||
      x.count !== y.count ||
      x.focus !== y.focus ||
      x.note !== y.note ||
      x.createdAt !== y.createdAt
    ) {
      return false;
    }
  }

  const aDel = Object.keys(a.deletedIds ?? {});
  const bDel = Object.keys(b.deletedIds ?? {});
  if (aDel.length !== bDel.length) return false;
  for (const key of aDel) {
    if ((a.deletedIds ?? {})[key] !== (b.deletedIds ?? {})[key]) return false;
  }

  return true;
}

export function downloadBackup(payload: StoragePayload): void {
  const datePart = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jugglelog-backup-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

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
};

/**
 * Loads saved juggling data from localStorage.
 * Keeping persistence isolated in this module makes it straightforward to
 * swap in IndexedDB or optional private GitHub repo sync later.
 */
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

  return {
    version: 1,
    goal,
    entries,
  };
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

import { useState } from 'react';
import { Trash2, Trophy } from 'lucide-react';
import { formatDayHeading, formatTime, getLocalDayKey } from '../lib/stats';
import { FOCUS_LABEL_MAP, type JuggleEntry } from '../types';
import { ModalDialog } from './ModalDialog';

interface HistoryListProps {
  entries: JuggleEntry[];
  allTimePR: number;
  onDelete: (id: string) => void;
}

export function HistoryList({ entries, allTimePR, onDelete }: HistoryListProps) {
  const [pendingDelete, setPendingDelete] = useState<JuggleEntry | null>(null);

  if (entries.length === 0) {
    return null;
  }

  // Group entries by local calendar day
  const groups: Array<{ dayKey: string; items: JuggleEntry[] }> = [];
  for (const entry of entries) {
    const dayKey = getLocalDayKey(new Date(entry.createdAt));
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.dayKey === dayKey) {
      lastGroup.items.push(entry);
    } else {
      groups.push({ dayKey, items: [entry] });
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          History
        </h2>
        <span className="text-xs font-medium text-slate-400">
          {entries.length} {entries.length === 1 ? 'set' : 'sets'}
        </span>
      </div>

      <div className="space-y-5">
        {groups.map((group) => (
          <div key={group.dayKey}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {formatDayHeading(group.dayKey)}
            </h3>
            <ul className="divide-y divide-slate-100">
              {group.items.map((entry) => {
                const isPR = allTimePR > 0 && entry.count === allTimePR;
                return (
                  <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-11 min-w-12 shrink-0 items-center justify-center rounded-xl px-2 text-lg font-bold tabular-nums ${
                          isPR
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {entry.count}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {FOCUS_LABEL_MAP[entry.focus]}
                          </span>
                          {isPR && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                              <Trophy className="h-3 w-3" aria-hidden="true" />
                              PR
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            {formatTime(entry.createdAt)}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="mt-0.5 truncate text-sm text-slate-600">{entry.note}</p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingDelete(entry)}
                      aria-label={`Delete ${entry.count}-touch set from ${formatTime(entry.createdAt)}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-emerald-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <ModalDialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete set?"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Remove the <strong className="text-slate-900">{pendingDelete.count}-touch</strong>{' '}
              ({FOCUS_LABEL_MAP[pendingDelete.focus]}) set logged at{' '}
              {formatTime(pendingDelete.createdAt)}?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingDelete(null)}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-11 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-rose-600"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </section>
  );
}

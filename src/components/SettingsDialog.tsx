import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { downloadBackup, parsePayload } from '../lib/storage';
import type { StoragePayload } from '../types';
import { ModalDialog } from './ModalDialog';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  data: StoragePayload;
  onUpdateGoal: (goal: number) => void;
  onImportData: (payload: StoragePayload) => void;
  onClearAll: () => void;
}

export function SettingsDialog({
  open,
  onClose,
  data,
  onUpdateGoal,
  onImportData,
  onClearAll,
}: SettingsDialogProps) {
  const [goalInput, setGoalInput] = useState(String(data.goal));
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const goalId = useId();

  const handleClose = () => {
    setConfirmClear(false);
    setFeedback(null);
    setGoalInput(String(data.goal));
    onClose();
  };

  const handleGoalSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = Number.parseInt(goalInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setFeedback({ kind: 'err', text: 'Goal must be at least 1 touch.' });
      return;
    }
    onUpdateGoal(parsed);
    setFeedback({ kind: 'ok', text: `Target goal updated to ${parsed} touches.` });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const imported = parsePayload(text);
      onImportData(imported);
      setGoalInput(String(imported.goal));
      setFeedback({
        kind: 'ok',
        text: `Imported ${imported.entries.length} ${imported.entries.length === 1 ? 'set' : 'sets'}.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not read backup file.',
      });
    }
  };

  return (
    <ModalDialog open={open} onClose={handleClose} title="Settings & Backup">
      <div className="space-y-6">
        {/* Target Goal */}
        <form onSubmit={handleGoalSubmit} className="space-y-2">
          <label htmlFor={goalId} className="block text-sm font-medium text-slate-700">
            Target Juggling Goal (touches)
          </label>
          <div className="flex gap-2">
            <input
              id={goalId}
              name="goal"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              enterKeyHint="done"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <button
              type="submit"
              className="min-h-11 shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              Save
            </button>
          </div>
        </form>

        {/* Export & Import */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <h2 className="text-sm font-medium text-slate-700">Local Data Backup</h2>
          <p className="text-xs text-slate-500">
            Data is stored privately on this device. Export a JSON backup anytime to save a copy or
            move to another phone.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                downloadBackup(data);
                setFeedback({ kind: 'ok', text: 'Backup downloaded.' });
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="visually-hidden"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Status feedback */}
        <div role="status" aria-live="polite">
          {feedback && (
            <p
              className={`rounded-xl px-3 py-2 text-sm font-medium ${
                feedback.kind === 'ok'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>

        {/* Clear All Data */}
        <div className="border-t border-slate-100 pt-4">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={data.entries.length === 0}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-rose-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear All Logged Sets
            </button>
          ) : (
            <div className="space-y-2 rounded-xl bg-rose-50 p-3 ring-1 ring-rose-200">
              <p className="text-sm font-medium text-rose-800">
                Permanently erase all {data.entries.length} logged sets?
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    setFeedback({ kind: 'ok', text: 'All sets cleared.' });
                  }}
                  className="min-h-10 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white"
                >
                  Yes, Clear All
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

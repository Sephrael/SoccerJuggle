import { useId, useRef, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, RotateCcw, Trophy } from 'lucide-react';
import { FOCUS_OPTIONS, type FocusType } from '../types';

interface QuickLogCardProps {
  currentPR: number;
  onLog: (entry: { count: number; focus: FocusType; note: string }) => void;
}

export function QuickLogCard({ currentPR, onLog }: QuickLogCardProps) {
  const [countText, setCountText] = useState('');
  const [focus, setFocus] = useState<FocusType>('any');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    isPR: boolean;
  } | null>(null);

  const countInputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();
  const countId = useId();
  const errorId = useId();
  const noteId = useId();

  const parsedCount = countText.trim() === '' ? 0 : Number.parseInt(countText, 10);
  const safeCount = Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 0;

  const bumpCount = (delta: number) => {
    const next = Math.max(0, safeCount + delta);
    setCountText(next === 0 ? '' : String(next));
    if (error && next > 0) setError('');
  };

  const handleCountChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 5);
    setCountText(digitsOnly);
    if (error && Number.parseInt(digitsOnly, 10) > 0) {
      setError('');
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (safeCount < 1) {
      setError('Enter at least 1 touch to log a set.');
      countInputRef.current?.focus();
      return;
    }

    const isNewPR = currentPR > 0 ? safeCount > currentPR : safeCount >= 1;
    onLog({
      count: safeCount,
      focus,
      note: note.trim(),
    });

    setStatusMessage({
      text:
        isNewPR && currentPR > 0
          ? `New PR! Logged ${safeCount} touches.`
          : `Logged ${safeCount} ${safeCount === 1 ? 'touch' : 'touches'}.`,
      isPR: isNewPR && currentPR > 0,
    });

    setCountText('');
    setNote('');
    setError('');
  };

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between">
        <h2 id={headingId} className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Log Juggling Set
        </h2>
        {safeCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setCountText('');
              setError('');
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} aria-labelledby={headingId} noValidate className="space-y-4">
        {/* Touch count entry + quick incrementers */}
        <div>
          <label htmlFor={countId} className="mb-1.5 block text-sm font-medium text-slate-700">
            Touches <span aria-hidden="true" className="text-emerald-600">*</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => bumpCount(-1)}
              aria-label="Decrease touches by 1"
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 active:scale-95 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Minus className="h-5 w-5" aria-hidden="true" />
            </button>

            <input
              ref={countInputRef}
              id={countId}
              name="count"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              enterKeyHint="done"
              autoComplete="off"
              placeholder="0"
              value={countText}
              onChange={(e) => handleCountChange(e.target.value)}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
              required
              className="h-14 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-center text-3xl font-bold tabular-nums text-slate-900 placeholder:text-slate-300 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />

            <button
              type="button"
              onClick={() => bumpCount(1)}
              aria-label="Increase touches by 1"
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 active:scale-95 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p id={errorId} role="alert" className="mt-1.5 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          {/* Sideline quick-add buttons */}
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {[1, 5, 10].map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => bumpCount(step)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 active:scale-95 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                +{step}
              </button>
            ))}
          </div>
        </div>

        {/* Focus / drill constraint radios */}
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-slate-700">Focus</legend>
          <div className="flex flex-wrap gap-2">
            {FOCUS_OPTIONS.map((opt) => {
              const radioId = `focus-${opt.value}`;
              const checked = focus === opt.value;
              return (
                <div key={opt.value} className="relative">
                  <input
                    id={radioId}
                    type="radio"
                    name="focus"
                    value={opt.value}
                    checked={checked}
                    onChange={() => setFocus(opt.value)}
                    className="peer visually-hidden"
                  />
                  <label
                    htmlFor={radioId}
                    className={`inline-flex min-h-10 cursor-pointer select-none items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600 ${
                      checked
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.shortLabel}
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        {/* Optional quick note */}
        <div>
          <label htmlFor={noteId} className="mb-1.5 block text-sm font-medium text-slate-700">
            Note <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id={noteId}
            name="note"
            type="text"
            maxLength={140}
            enterKeyHint="done"
            placeholder="e.g. Size 4 ball, windy, turf"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <button
          type="submit"
          className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white shadow-sm active:scale-[0.99] hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          Log Set
        </button>

        {/* Live status announcement */}
        <div role="status" aria-live="polite" className="min-h-6">
          {statusMessage && (
            <p
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                statusMessage.isPR
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {statusMessage.isPR && <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />}
              {statusMessage.text}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}

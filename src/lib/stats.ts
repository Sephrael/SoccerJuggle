import type { JuggleEntry } from '../types';

export interface ChartPoint {
  id: string;
  label: string;
  value: number;
  sublabel?: string;
  isPR?: boolean;
}

export interface JuggleStats {
  allTimePR: number;
  todayBest: number;
  todayTouches: number;
  todaySets: number;
  totalSets: number;
  practiceStreakDays: number;
  recentSetPoints: ChartPoint[];
  dailyBestPoints: ChartPoint[];
}

export function getLocalDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDayHeading(dayKey: string, now = new Date()): string {
  const todayKey = getLocalDayKey(now);
  if (dayKey === todayKey) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dayKey === getLocalDayKey(yesterday)) return 'Yesterday';

  const [y, m, d] = dayKey.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function computeStats(entries: JuggleEntry[], now = new Date()): JuggleStats {
  const todayKey = getLocalDayKey(now);

  let allTimePR = 0;
  let todayBest = 0;
  let todayTouches = 0;
  let todaySets = 0;

  const byDay = new Map<string, { best: number; total: number; sets: number }>();

  for (const entry of entries) {
    if (entry.count > allTimePR) allTimePR = entry.count;

    const dayKey = getLocalDayKey(new Date(entry.createdAt));
    if (dayKey === todayKey) {
      if (entry.count > todayBest) todayBest = entry.count;
      todayTouches += entry.count;
      todaySets += 1;
    }

    const existing = byDay.get(dayKey);
    if (existing) {
      existing.best = Math.max(existing.best, entry.count);
      existing.total += entry.count;
      existing.sets += 1;
    } else {
      byDay.set(dayKey, { best: entry.count, total: entry.count, sets: 1 });
    }
  }

  // Consecutive practice days ending today (or yesterday if no sets logged yet today)
  let practiceStreakDays = 0;
  const cursor = new Date(now);
  if (!byDay.has(getLocalDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (byDay.has(getLocalDayKey(cursor))) {
    practiceStreakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Last 10 sets in chronological order
  const lastTen = entries.slice(0, 10).reverse();
  const recentSetPoints: ChartPoint[] = lastTen.map((entry, idx) => ({
    id: entry.id,
    label: `#${entries.length - lastTen.length + idx + 1}`,
    value: entry.count,
    sublabel: formatTime(entry.createdAt),
    isPR: allTimePR > 0 && entry.count === allTimePR,
  }));

  // Last 7 active days in chronological order
  const sortedDays = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7);

  const dailyBestPoints: ChartPoint[] = sortedDays.map(([dayKey, info]) => {
    const [, m, d] = dayKey.split('-').map(Number);
    return {
      id: dayKey,
      label: dayKey === todayKey ? 'Today' : `${m}/${d}`,
      value: info.best,
      sublabel: `${info.sets} ${info.sets === 1 ? 'set' : 'sets'}`,
      isPR: allTimePR > 0 && info.best === allTimePR,
    };
  });

  return {
    allTimePR,
    todayBest,
    todayTouches,
    todaySets,
    totalSets: entries.length,
    practiceStreakDays,
    recentSetPoints,
    dailyBestPoints,
  };
}

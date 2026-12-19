export type FocusType = 'any' | 'right' | 'left' | 'alternating' | 'thighs';

export interface JuggleEntry {
  id: string;
  count: number;
  focus: FocusType;
  note: string;
  createdAt: string; // ISO-8601 timestamp
}

export interface StoragePayload {
  version: 1;
  goal: number;
  entries: JuggleEntry[];
}

export const FOCUS_OPTIONS: ReadonlyArray<{
  value: FocusType;
  label: string;
  shortLabel: string;
}> = [
  { value: 'any', label: 'Any Touch', shortLabel: 'Any' },
  { value: 'right', label: 'Right Foot', shortLabel: 'Right' },
  { value: 'left', label: 'Left Foot', shortLabel: 'Left' },
  { value: 'alternating', label: 'Alternating', shortLabel: 'Alt' },
  { value: 'thighs', label: 'Thighs', shortLabel: 'Thighs' },
];

export const FOCUS_LABEL_MAP: Record<FocusType, string> = {
  any: 'Any',
  right: 'Right Foot',
  left: 'Left Foot',
  alternating: 'Alternating',
  thighs: 'Thighs',
};

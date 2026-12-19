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
  goalUpdatedAt?: string;
  entries: JuggleEntry[];
  /** Tombstones for deleted entry IDs (id -> deletedAt ISO) so deletions sync across devices */
  deletedIds?: Record<string, string>;
}

export interface SyncConfig {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  token: string;
}

export interface EncryptedVault {
  v: 1;
  alg: 'PBKDF2-SHA256-AES256-GCM';
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  ciphertext: string; // base64
  repoHint: string; // non-sensitive display hint e.g. "Sephrael/SoccerJuggleData"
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

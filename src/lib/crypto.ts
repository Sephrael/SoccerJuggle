import type { EncryptedVault, SyncConfig } from '../types';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64.replace(/\s+/g, ''));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Decrypts the public app's encrypted sync vault using the user's password.
 * Throws if the password is incorrect or the vault payload is malformed.
 */
export async function decryptVault(vault: EncryptedVault, password: string): Promise<SyncConfig> {
  const salt = base64ToBytes(vault.salt);
  const iv = base64ToBytes(vault.iv);
  const ciphertext = base64ToBytes(vault.ciphertext);

  const key = await deriveAesKey(password, salt, vault.iterations);

  let plaintextBuffer: ArrayBuffer;
  try {
    plaintextBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  } catch {
    throw new Error('Incorrect password. Please try again.');
  }

  const decoded = new TextDecoder().decode(plaintextBuffer);
  const parsed: unknown = JSON.parse(decoded);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Decrypted sync config is invalid.');
  }

  const cfg = parsed as Partial<SyncConfig>;
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    throw new Error('Decrypted sync config is missing required fields.');
  }

  return {
    owner: cfg.owner,
    repo: cfg.repo,
    branch: cfg.branch || 'main',
    path: cfg.path || 'juggling-data.json',
    token: cfg.token,
  };
}

/**
 * Encrypts a SyncConfig into an EncryptedVault using PBKDF2-SHA256 + AES-256-GCM.
 */
export async function encryptVault(
  config: SyncConfig,
  password: string,
  iterations = 600_000
): Promise<EncryptedVault> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveAesKey(password, salt, iterations);

  const encoded = new TextEncoder().encode(JSON.stringify(config));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return {
    v: 1,
    alg: 'PBKDF2-SHA256-AES256-GCM',
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    repoHint: `${config.owner}/${config.repo}`,
  };
}

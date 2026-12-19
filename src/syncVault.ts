import type { EncryptedVault } from './types';

/**
 * Encrypted private-repo sync vault.
 *
 * Run `npm run setup-sync` locally to encrypt your fine-grained GitHub PAT
 * with a password of your choice and populate this file automatically.
 * The plaintext token is never written here or committed to git.
 */
export const SYNC_VAULT: EncryptedVault | null = null;

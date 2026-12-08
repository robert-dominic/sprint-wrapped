import { invoke } from '@forge/bridge';

/**
 * Checks that the backend resolver answers. Replaced by real calls from spec 01.
 * @returns {Promise<{ ok: boolean }>}
 */
export function ping() {
  return invoke('ping');
}

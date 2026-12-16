/**
 * Kept storage (Lite 21), part of src/platform. Its own module, loaded when first needed, so it
 * adds nothing to the first screen's script (Lite 02 budget).
 */
let askedToKeep = false;

/**
 * Asks the browser to keep Lite's data (IndexedDB) instead of clearing it when space runs low or
 * the site goes unused for weeks (Safari's 7-day rule for sites that aren't installed). Asked once
 * per session, after there is something worth keeping (first save) or when opened installed.
 * Chrome and Safari answer without a dialog; true = kept, false = refused, undefined = unsupported.
 */
export async function keepStorage(again = false): Promise<boolean | undefined> {
  const s = navigator.storage;
  if (!s?.persist) return undefined;
  if (await s.persisted()) return true;
  if (askedToKeep && !again) return false;
  askedToKeep = true;
  return s.persist().catch(() => false);
}

/** Whether the browser has promised to keep Lite's data on this phone. */
export const storageKept = async (): Promise<boolean | undefined> => (navigator.storage?.persisted ? navigator.storage.persisted() : undefined);

import type { Catalog } from '../contracts';

/** Change the number when the shape of the data changes, so old data is not read. */
const KEY = 'routeback-mock-1';

// The browser may block the storage. The mock then works in memory only.

export function readCatalog(): Catalog | null {
  try {
    const text = localStorage.getItem(KEY);
    return text ? (JSON.parse(text) as Catalog) : null;
  } catch {
    return null;
  }
}

export function writeCatalog(catalog: Catalog | null) {
  try {
    if (catalog) localStorage.setItem(KEY, JSON.stringify(catalog));
    else localStorage.removeItem(KEY);
  } catch {
    // Nothing to do: the data stays in memory.
  }
}

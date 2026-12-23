import type { UserPriceOverride } from '../types/nutrition';

const DB_NAME = 'nutro_lk_db';
const DB_VERSION = 1;
const STORE_NAME = 'price_overrides';
const LS_FALLBACK_KEY = 'nutro_lk_price_overrides_v2';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'food_id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readLocalStorage(): Record<string, UserPriceOverride> {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, UserPriceOverride>;
  } catch {
    return {};
  }
}

function writeLocalStorage(map: Record<string, UserPriceOverride>) {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadPriceOverrides(): Promise<
  Record<string, UserPriceOverride>
> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as UserPriceOverride[];
        const map: Record<string, UserPriceOverride> = {};
        for (const item of list) {
          map[item.food_id] = item;
        }
        // Merge any LocalStorage mirror if IndexedDB was empty
        if (list.length === 0) {
          resolve(readLocalStorage());
          return;
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readLocalStorage();
  }
}

export async function savePriceOverride(
  override: UserPriceOverride
): Promise<void> {
  const current = readLocalStorage();
  current[override.food_id] = override;
  writeLocalStorage(current);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(override);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // LocalStorage fallback already saved
  }
}

export async function deletePriceOverride(foodId: string): Promise<void> {
  const current = readLocalStorage();
  delete current[foodId];
  writeLocalStorage(current);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(foodId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // LocalStorage fallback already updated
  }
}

export async function clearAllPriceOverrides(): Promise<void> {
  writeLocalStorage({});
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // LocalStorage fallback already cleared
  }
}

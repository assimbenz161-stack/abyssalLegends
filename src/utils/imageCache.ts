/**
 * Image Cache & AI Art Generation Service
 * Provides client-side persistent caching using IndexedDB (with memory/localStorage fallback)
 * and proxies image generation requests to the server API.
 */

const DB_NAME = 'abyssal_legends_art_cache';
const DB_VERSION = 1;
const STORE_NAME = 'art_assets';
const FALLBACK_PREFIX = 'abyssal_art_cache_';

// In-memory cache as reliable fallback
const memoryCache = new Map<string, string>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function getDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => {
          resolve(req.result);
        };
        req.onerror = () => {
          console.warn('[imageCache] IndexedDB open error, falling back to storage/memory');
          resolve(null);
        };
        req.onblocked = () => {
          console.warn('[imageCache] IndexedDB open blocked');
          resolve(null);
        };
      } catch (err) {
        console.warn('[imageCache] IndexedDB initialization failed:', err);
        resolve(null);
      }
    });
  }
  return dbPromise;
}

/**
 * Retrieve all cached artwork mapping key -> data URL / image URL.
 */
export async function getAllCachedArt(): Promise<Record<string, string>> {
  const result: Record<string, string> = {};

  // First copy from in-memory fallback
  for (const [key, value] of memoryCache.entries()) {
    result[key] = value;
  }

  // Load from localStorage if present
  try {
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(FALLBACK_PREFIX)) {
          const artKey = k.slice(FALLBACK_PREFIX.length);
          const val = localStorage.getItem(k);
          if (val) {
            result[artKey] = val;
            memoryCache.set(artKey, val);
          }
        }
      }
    }
  } catch {
    // Ignore localStorage access issues
  }

  // Next query IndexedDB for full high-resolution assets
  try {
    const db = await getDb();
    if (db) {
      const records = await new Promise<Array<{ key: string; value: string }>>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });

      for (const item of records) {
        if (item && item.key && item.value) {
          result[item.key] = item.value;
          memoryCache.set(item.key, item.value);
        }
      }
    }
  } catch (err) {
    console.warn('[imageCache] Error querying IndexedDB:', err);
  }

  return result;
}

/**
 * Store an art piece by key.
 */
export async function setCachedArt(key: string, dataUrl: string): Promise<void> {
  if (!key || !dataUrl) return;

  memoryCache.set(key, dataUrl);

  try {
    const db = await getDb();
    if (db) {
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.put({ key, value: dataUrl, updatedAt: Date.now() });
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        } catch (e) {
          reject(e);
        }
      });
      return;
    }
  } catch (err) {
    console.warn('[imageCache] Failed to write to IndexedDB, saving to fallback:', err);
  }

  // Fallback to localStorage if under reasonable length (e.g. not huge multi-megabyte string)
  try {
    if (typeof localStorage !== 'undefined' && dataUrl.length < 500000) {
      localStorage.setItem(`${FALLBACK_PREFIX}${key}`, dataUrl);
    }
  } catch {
    // Ignore quota errors
  }
}

/**
 * Remove an art piece by key.
 */
export async function removeCachedArt(key: string): Promise<void> {
  memoryCache.delete(key);

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(`${FALLBACK_PREFIX}${key}`);
    }
  } catch {
    // Ignore
  }

  try {
    const db = await getDb();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.delete(key);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  } catch {
    // Ignore
  }
}

/**
 * Request AI image generation from the server.
 */
export async function requestGeneratedArt(
  prompt: string,
  aspectRatio: string = '1:1'
): Promise<string> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('A prompt is required for artwork generation.');
  }

  const res = await fetch('/api/generate-art', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: trimmed, aspectRatio }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    imageDataUrl?: string;
    error?: string;
  };

  if (!res.ok || !data.imageDataUrl) {
    throw new Error(data.error || 'Failed to generate artwork from Gemini.');
  }

  return data.imageDataUrl;
}

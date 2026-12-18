const DB_NAME = 'abyssal_legends_art_cache';
const DB_VERSION = 1;
const STORE_NAME = 'art';
const FALLBACK_STORAGE_KEY = 'abyssal_legends_art_cache_v1';

const memoryCache = new Map<string, string>();

function openArtDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalFallback(): Record<string, string> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalFallback(map: Record<string, string>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors in fallback mode.
  }
}

export async function getAllCachedArt(): Promise<Record<string, string>> {
  const result: Record<string, string> = { ...readLocalFallback() };
  memoryCache.forEach((v, k) => {
    result[k] = v;
  });

  const db = await openArtDb();
  if (!db) return result;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
            result[cursor.key] = cursor.value;
            memoryCache.set(cursor.key, cursor.value);
          }
          cursor.continue();
        } else {
          db.close();
          resolve(result);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(result);
      };
    } catch {
      db.close();
      resolve(result);
    }
  });
}

export async function setCachedArt(key: string, dataUrl: string): Promise<void> {
  if (!key || !dataUrl) return;
  memoryCache.set(key, dataUrl);

  const db = await openArtDb();
  if (!db) {
    const map = readLocalFallback();
    map[key] = dataUrl;
    writeLocalFallback(map);
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(dataUrl, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function removeCachedArt(key: string): Promise<void> {
  if (!key) return;
  memoryCache.delete(key);

  const fallback = readLocalFallback();
  if (key in fallback) {
    delete fallback[key];
    writeLocalFallback(fallback);
  }

  const db = await openArtDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function requestGeneratedArt(
  prompt: string,
  aspectRatio: string = '1:1'
): Promise<string> {
  const res = await fetch('/api/generate-art', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, aspectRatio }),
  });

  let data: { imageDataUrl?: string; error?: string } | null = null;
  try {
    data = (await res.json()) as { imageDataUrl?: string; error?: string };
  } catch {
    data = null;
  }

  if (!res.ok || !data?.imageDataUrl) {
    throw new Error(
      data?.error || 'Failed to generate artwork. Ensure GEMINI_API_KEY is configured.'
    );
  }

  return data.imageDataUrl;
}

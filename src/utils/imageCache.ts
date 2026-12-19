const DB_NAME = 'abyssal_legends_art_cache';
const STORE_NAME = 'art';
const DB_VERSION = 1;

const memoryCache = new Map<string, string>();

function openArtDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getAllCachedArt(): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const [k, v] of memoryCache.entries()) {
    result[k] = v;
  }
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
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, key);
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
  const db = await openArtDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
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
  aspectRatio: '1:1' | '16:9' | '3:4' | '4:3' | '9:16' = '1:1'
): Promise<string> {
  const res = await fetch('/api/generate-art', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, aspectRatio }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    imageDataUrl?: string;
    error?: string;
  };
  if (!res.ok || !data.imageDataUrl) {
    throw new Error(data.error || 'Failed to generate artwork via server API.');
  }
  return data.imageDataUrl;
}

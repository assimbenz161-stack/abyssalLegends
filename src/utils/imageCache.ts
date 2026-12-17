const DB_NAME = 'abyssal_legends_art_cache';
const DB_VERSION = 1;
const STORE_NAME = 'art_entries';

interface ArtCacheEntry {
  key: string;
  dataUrl: string;
  updatedAt: number;
}

const memoryFallback = new Map<string, string>();

function openArtDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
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
  for (const [k, v] of memoryFallback.entries()) {
    result[k] = v;
  }

  const db = await openArtDb();
  if (!db) return result;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const entries = (req.result ?? []) as ArtCacheEntry[];
        for (const entry of entries) {
          if (entry && typeof entry.key === 'string' && typeof entry.dataUrl === 'string') {
            result[entry.key] = entry.dataUrl;
            memoryFallback.set(entry.key, entry.dataUrl);
          }
        }
        resolve(result);
      };
      req.onerror = () => resolve(result);
    } catch {
      resolve(result);
    }
  });
}

export async function setCachedArt(key: string, dataUrl: string): Promise<void> {
  if (!key || !dataUrl) return;
  memoryFallback.set(key, dataUrl);

  const db = await openArtDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const entry: ArtCacheEntry = { key, dataUrl, updatedAt: Date.now() };
      const req = store.put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function removeCachedArt(key: string): Promise<void> {
  if (!key) return;
  memoryFallback.delete(key);

  const db = await openArtDb();
  if (!db) return;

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

export async function requestGeneratedArt(
  prompt: string,
  aspectRatio: string = '1:1'
): Promise<string> {
  const response = await fetch('/api/generate-art', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, aspectRatio }),
  });

  const data = (await response.json()) as { imageDataUrl?: string; error?: string };
  if (!response.ok || !data.imageDataUrl) {
    throw new Error(
      data.error || 'Failed to generate artwork via Gemini Image API.'
    );
  }
  return data.imageDataUrl;
}

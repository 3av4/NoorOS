export interface StorageBackend {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  readonly name: string;
}

const memory = new Map<string, string>();
const memoryBackend: StorageBackend = {
  name: 'Memory',
  async get(key) { return memory.get(key) ?? null; },
  async set(key, value) { memory.set(key, value); },
  async delete(key) { memory.delete(key); },
};

export async function createStorage(): Promise<StorageBackend> {
  void navigator.storage?.persist?.().catch(() => false);
  try {
    if (navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      return {
        name: 'OPFS',
        async get(key) {
          try { return await (await (await root.getFileHandle(key)).getFile()).text(); }
          catch (error) { if (error instanceof DOMException && error.name === 'NotFoundError') return null; throw error; }
        },
        async delete(key) {
          try { await root.removeEntry(key); }
          catch (error) { if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error; }
        },
        async set(key, value) {
          const handle = await root.getFileHandle(key, { create: true });
          const stream = await handle.createWritable();
          await stream.write(value);
          await stream.close();
        },
      };
    }
  } catch { /* Try IndexedDB. */ }
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('novaos', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('data');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Database is blocked'));
    });
    return {
      name: 'IndexedDB',
      get(key) { return new Promise((resolve, reject) => {
        const request = db.transaction('data').objectStore('data').get(key);
        request.onsuccess = () => resolve(typeof request.result === 'string' ? request.result : null);
        request.onerror = () => reject(request.error);
      }); },
      delete(key) { return new Promise((resolve, reject) => {
        const transaction = db.transaction('data', 'readwrite');
        transaction.objectStore('data').delete(key);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      }); },
      set(key, value) { return new Promise((resolve, reject) => {
        const transaction = db.transaction('data', 'readwrite');
        transaction.objectStore('data').put(value, key);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      }); },
    };
  } catch { return memoryBackend; }
}

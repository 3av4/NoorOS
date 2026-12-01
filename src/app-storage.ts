import type { StorageBackend } from './storage';

export type AppOperation = 'get' | 'set' | 'remove';
export interface AppRequest { operation: AppOperation; key: string; value?: string }

const queues = new WeakMap<StorageBackend, Map<string, Promise<void>>>();

/** Only this object maps application requests to a scoped backing-store key. */
export class AppStorage {
  private readonly file: string;

  constructor(private readonly storage: StorageBackend, appId: string) {
    if (!/^app-[a-z0-9-]{1,76}$/.test(appId)) throw new Error('Invalid app ID');
    this.file = `appdata-${appId}.json`;
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    let backendQueues = queues.get(this.storage);
    if (!backendQueues) { backendQueues = new Map(); queues.set(this.storage, backendQueues); }
    const previous = backendQueues.get(this.file) ?? Promise.resolve();
    const result = previous.then(operation);
    const settled = result.then(() => undefined, () => undefined);
    backendQueues.set(this.file, settled);
    void settled.then(() => { if (backendQueues?.get(this.file) === settled) backendQueues.delete(this.file); });
    return result;
  }

  request(request: AppRequest): Promise<string | null> {
    return this.enqueue(() => this.execute(request));
  }

  clear(): Promise<void> {
    return this.enqueue(() => this.storage.delete(this.file));
  }

  private async execute(request: AppRequest): Promise<string | null> {
    if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(request.key)) throw new Error('Invalid key');
    if (!['get', 'set', 'remove'].includes(request.operation)) throw new Error('Invalid operation');
    if (request.operation === 'set' && (typeof request.value !== 'string' || request.value.length > 4096)) {
      throw new Error('Value must be a string of at most 4096 characters');
    }
    const raw = await this.storage.get(this.file);
    const data: Record<string, string> = Object.create(null) as Record<string, string>;
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid stored data');
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value !== 'string') throw new Error('Invalid stored data');
        data[key] = value;
      }
    }
    if (request.operation === 'get') return Object.hasOwn(data, request.key) ? data[request.key] : null;
    if (request.operation === 'set') data[request.key] = request.value!;
    else delete data[request.key];
    const serialized = JSON.stringify(data);
    if (Object.keys(data).length > 64 || serialized.length > 65536) throw new Error('App storage quota exceeded');
    await this.storage.set(this.file, serialized);
    return null;
  }
}

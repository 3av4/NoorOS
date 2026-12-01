import { describe, expect, it } from 'vitest';
import { AppStorage } from './app-storage';
import type { StorageBackend } from './storage';

function makeBackend(): StorageBackend {
  const values = new Map<string, string>();
  return {
    name: 'Test',
    async get(key) { return values.get(key) ?? null; },
    async set(key, value) { values.set(key, value); },
    async delete(key) { values.delete(key); },
  };
}

describe('per-app storage', () => {
  it('isolates data between applications and deletes it', async () => {
    const backend = makeBackend();
    const a = new AppStorage(backend, 'app-a');
    const b = new AppStorage(backend, 'app-b');
    await a.request({ operation: 'set', key: 'value', value: 'private' });
    expect(await b.request({ operation: 'get', key: 'value' })).toBeNull();
    expect(await a.request({ operation: 'get', key: 'value' })).toBe('private');
    await a.clear();
    expect(await a.request({ operation: 'get', key: 'value' })).toBeNull();
  });
  it('serializes simultaneous writes even across multiple instances', async () => {
    const backend = makeBackend();
    const a = new AppStorage(backend, 'app-same');
    const b = new AppStorage(backend, 'app-same');
    await Promise.all([
      a.request({ operation: 'set', key: 'first', value: '1' }),
      b.request({ operation: 'set', key: 'second', value: '2' }),
    ]);
    expect(await a.request({ operation: 'get', key: 'first' })).toBe('1');
    expect(await b.request({ operation: 'get', key: 'second' })).toBe('2');
  });
  it('validates operations, keys, values and quotas', async () => {
    const app = new AppStorage(makeBackend(), 'app-limit');
    await expect(app.request({ operation: 'get', key: '../state.json' })).rejects.toThrow();
    await expect(app.request({ operation: 'set', key: 'value', value: 'x'.repeat(4097) })).rejects.toThrow();
    for (let index = 0; index < 64; index++) {
      await app.request({ operation: 'set', key: String(index), value: 'ok' });
    }
    await expect(app.request({ operation: 'set', key: 'overflow', value: 'x' })).rejects.toThrow();
    expect(await app.request({ operation: 'get', key: 'overflow' })).toBeNull();
    await app.request({ operation: 'remove', key: '0' });
    expect(await app.request({ operation: 'get', key: '0' })).toBeNull();
  });
  it('does not overwrite corrupt storage', async () => {
    const backend = makeBackend();
    await backend.set('appdata-app-a.json', '{');
    const app = new AppStorage(backend, 'app-a');
    await expect(app.request({ operation: 'set', key: 'x', value: 'y' })).rejects.toThrow();
    expect(await backend.get('appdata-app-a.json')).toBe('{');
  });
});

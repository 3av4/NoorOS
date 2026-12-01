import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

describe('service worker cache matching', () => {
  it('uses versioned cached assets despite Vary and serves recovery separately from the shell', async () => {
    const handlers: Record<string, (event: unknown) => void> = {};
    const match = vi.fn(async (request: string | { url: string }, options?: { ignoreVary?: boolean }) => {
      const url = typeof request === 'string' ? request : request.url;
      if (!options?.ignoreVary) return undefined;
      if (url.endsWith('/app.js')) return 'cached script';
      if (url.endsWith('/recover.html')) return 'cached recovery';
      if (url === './index.html') return 'cached shell';
      return undefined;
    });
    const cache = { match, put: vi.fn() };
    const scope = 'https://example.test/preview/';
    const context = {
      self: {
        registration: { scope }, location: { origin: 'https://example.test' },
        addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler; },
      },
      caches: { open: async () => cache },
      fetch: vi.fn(async () => { throw new Error('offline'); }),
      URL, Set, Response,
    };
    const source = readFileSync('scripts/sw.js', 'utf8');
    runInNewContext(`const CACHE_VERSION = 'test'; const ASSETS = ['./app.js', './recover.html'];\n${source}`, context);
    const request = async (url: string, mode: string) => {
      let response: Promise<unknown> | undefined;
      handlers.fetch({ request: { method: 'GET', url, mode }, respondWith: (value: Promise<unknown>) => { response = value; } });
      if (!response) throw new Error('No response');
      return response;
    };
    expect(await request(`${scope}app.js`, 'cors')).toBe('cached script');
    expect(await request(scope, 'navigate')).toBe('cached shell');
    expect(await request(`${scope}recover.html`, 'navigate')).toBe('cached recovery');
    expect(context.fetch).not.toHaveBeenCalled();
  });
});

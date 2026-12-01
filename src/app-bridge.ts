import { AppStorage, type AppOperation } from './app-storage';
import type { StorageBackend } from './storage';

// This bootstrap runs before the application's own scripts inside an opaque-origin iframe.
const bootstrap = `<script>
(() => {
  let next = 0;
  const pending = new Map();
  function call(operation, key, value) {
    if (pending.size >= 64) return Promise.reject(new Error('Too many pending requests'));
    const id = ++next;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('Storage request timed out')); }, 10000);
      pending.set(id, { resolve, reject, timer });
      parent.postMessage({ novaRequest: true, id, operation, key, value }, '*');
    });
  }
  addEventListener('message', event => {
    if (event.source !== parent || !event.data || event.data.novaResponse !== true) return;
    const request = pending.get(event.data.id);
    if (!request) return;
    clearTimeout(request.timer); pending.delete(event.data.id);
    if (event.data.ok) request.resolve(event.data.value);
    else request.reject(new Error(event.data.error || 'Storage failed'));
  });
  window.Nova = Object.freeze({ storage: Object.freeze({
    get: key => call('get', key),
    set: (key, value) => call('set', key, value),
    remove: key => call('remove', key)
  }) });
})();
</script>`;

export function attachAppBridge(frame: HTMLIFrameElement, html: string, storage: StorageBackend, appId: string): { dispose: () => void; clear: () => Promise<void> } {
  const appStorage = new AppStorage(storage, appId);
  let active = true;
  let windowStart = Date.now();
  let count = 0;
  const onMessage = (event: MessageEvent<unknown>) => {
    if (!active || event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object') return;
    const message = event.data as Record<string, unknown>;
    if (message.novaRequest !== true || !Number.isSafeInteger(message.id) || typeof message.key !== 'string' || typeof message.operation !== 'string') return;
    if (Date.now() - windowStart >= 60_000) { windowStart = Date.now(); count = 0; }
    const respond = (response: Record<string, unknown>) => {
      if (active) frame.contentWindow?.postMessage({ novaResponse: true, id: message.id, ...response }, '*');
    };
    if (++count > 120) { respond({ ok: false, error: 'Request limit exceeded' }); return; }
    void appStorage.request({ operation: message.operation as AppOperation, key: message.key, value: typeof message.value === 'string' ? message.value : undefined })
      .then(value => respond({ ok: true, value }), () => respond({ ok: false, error: 'Storage request failed' }));
  };
  window.addEventListener('message', onMessage);
  frame.srcdoc = `<!doctype html>${bootstrap}${html}`;
  const dispose = () => { active = false; window.removeEventListener('message', onMessage); };
  return { dispose, clear: () => appStorage.clear() };
}

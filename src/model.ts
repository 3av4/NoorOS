export const NAME = 'NovaOS';
export interface Task { id: string; text: string; done: boolean }
export interface InstalledApp { id: string; name: string; html: string }
export interface State { installedApps: InstalledApp[]; studioHtml: string | null; notes: string; tasks: Task[]; theme: 'light' | 'dark'; language: 'en' | 'ar' }
export function defaultState(): State { return { installedApps: [], studioHtml: null, notes: '', tasks: [], theme: 'light', language: 'en' }; }
export function parseState(value: string | null): State {
  if (!value) return defaultState();
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== 'object') return defaultState();
    const input = data as Record<string, unknown>;
    return {
      installedApps: Array.isArray(input.installedApps) ? input.installedApps.filter((app): app is InstalledApp =>
        !!app && typeof app === 'object' && typeof app.id === 'string' && /^app-[a-z0-9-]{1,76}$/.test(app.id) &&
        typeof app.name === 'string' && app.name.length > 0 && app.name.length <= 60 &&
        typeof app.html === 'string' && app.html.length <= 200_000).slice(0, 20) : [],
      studioHtml: typeof input.studioHtml === 'string' ? input.studioHtml : null,
      notes: typeof input.notes === 'string' ? input.notes : '',
      tasks: Array.isArray(input.tasks) ? input.tasks.filter((task): task is Task =>
        !!task && typeof task.id === 'string' && typeof task.text === 'string' && typeof task.done === 'boolean') : [],
      theme: input.theme === 'dark' ? 'dark' : 'light',
      language: input.language === 'ar' ? 'ar' : 'en',
    };
  } catch { return defaultState(); }
}

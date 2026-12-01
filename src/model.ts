export const NAME = 'NovaOS';
export interface Task { id: string; text: string; done: boolean }
export interface State { notes: string; tasks: Task[]; theme: 'light' | 'dark'; language: 'en' | 'ar' }
export function defaultState(): State { return { notes: '', tasks: [], theme: 'light', language: 'en' }; }
export function parseState(value: string | null): State {
  if (!value) return defaultState();
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== 'object') return defaultState();
    const input = data as Record<string, unknown>;
    return {
      notes: typeof input.notes === 'string' ? input.notes : '',
      tasks: Array.isArray(input.tasks) ? input.tasks.filter((task): task is Task =>
        !!task && typeof task.id === 'string' && typeof task.text === 'string' && typeof task.done === 'boolean') : [],
      theme: input.theme === 'dark' ? 'dark' : 'light',
      language: input.language === 'ar' ? 'ar' : 'en',
    };
  } catch { return defaultState(); }
}

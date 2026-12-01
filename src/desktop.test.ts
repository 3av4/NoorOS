// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('desktop workspace', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('opens apps, searches and closes the app window', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    await import('./main');
    await vi.waitFor(() => expect(document.querySelector('.desktop')).not.toBeNull());
    const search = document.querySelector<HTMLButtonElement>('.search-open')!;
    search.click();
    const searchInput = document.querySelector<HTMLInputElement>('.search-field input')!;
    searchInput.value = 'notes';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    const results = document.querySelectorAll('.search-result');
    expect(results).toHaveLength(1);
    (results[0] as HTMLButtonElement).click();
    expect(document.querySelector('.notes-editor')).not.toBeNull();
    (document.querySelector('.window .close') as HTMLButtonElement).click();
    expect(document.querySelector('.window')).toBeNull();
    const taskButton = document.querySelector<HTMLButtonElement>('[data-open="tasks"]')!;
    taskButton.click();
    const input = document.querySelector<HTMLInputElement>('.task-form input')!;
    input.value = 'A real task';
    document.querySelector<HTMLFormElement>('.task-form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(document.querySelector('.task-list')?.textContent).toContain('A real task');
  });
});

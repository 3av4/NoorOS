import { describe, expect, it } from 'vitest';
import { createTemplate, studioTemplates } from './studio-templates';

describe('Studio templates', () => {
  it('generates standalone pages for each template', () => {
    for (const template of studioTemplates) {
      const html = createTemplate(template.id, 'My project');
      expect(html).toContain('<!doctype html>');
      expect(html).toContain('<h1>My project</h1>');
    }
  });
  it('escapes the app name instead of inserting markup', () => {
    const html = createTemplate('welcome', '<img src=x onerror=alert(1)>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });
  it('makes the checklist temporary explicitly', () => {
    expect(createTemplate('checklist', 'Tasks')).toContain('resets when the preview reloads');
  });
});

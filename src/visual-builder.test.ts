import { describe, expect, it } from 'vitest';
import { buildVisualHtml } from './visual-builder';

describe('visual builder', () => {
  it('generates components in order and includes independent counters', () => {
    const html = buildVisualHtml([
      { kind: 'heading', text: 'One' },
      { kind: 'counter', text: 'Counter A' },
      { kind: 'counter', text: 'Counter B' },
    ], '#abcdef');
    expect(html.indexOf('One')).toBeLessThan(html.indexOf('Counter A'));
    expect(html.match(/class="counter"/g)).toHaveLength(2);
    expect(html).toContain('background: #abcdef');
  });
  it('escapes component text and rejects invalid CSS colors', () => {
    const html = buildVisualHtml([{ kind: 'text', text: '<script>alert(1)</script>' }], 'red; color: red');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('background: #435d4b');
  });
});

import { describe, expect, it } from 'vitest';
import { calculate } from './calculator';

describe('calculator', () => {
  it('respects precedence and parentheses', () => {
    expect(calculate('2 + 3 * 4')).toBe(14);
    expect(calculate('(2 + 3) * -4')).toBe(-20);
    expect(calculate('1e3 / 2')).toBe(500);
  });
  it('accepts Arabic digits and symbols', () => {
    expect(calculate('١٢٫٥ × ٢')).toBe(25);
    expect(calculate('۱۲ ÷ ۳')).toBe(4);
  });
  it('rejects invalid, dangerous and unbounded input', () => {
    for (const input of ['', '1/0', '2+foo', '1;alert(1)', '1e999', '('.repeat(65) + '1' + ')'.repeat(65), '1'.repeat(513)]) {
      expect(() => calculate(input)).toThrow();
    }
  });
});

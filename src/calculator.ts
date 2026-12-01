/** A deliberately small arithmetic parser. It never executes user input as code. */
export function calculate(source: string): number {
  const text = source.replace(/[٠-٩۰-۹]/g, digit => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x6f0 ? code - 0x6f0 : code - 0x660);
  }).replaceAll('٫', '.').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-');
  if (text.length > 512) throw new Error('Expression is too long');
  let position = 0;
  let depth = 0;
  const skip = () => { while (/\s/.test(text[position] ?? '') && position < text.length) position++; };
  const consume = (token: string) => {
    skip();
    if (text[position] !== token) return false;
    position++;
    return true;
  };
  const primary = (): number => {
    skip();
    if (consume('(')) {
      if (++depth > 64) throw new Error('Expression is too deeply nested');
      const value = expression();
      if (!consume(')')) throw new Error('Missing closing parenthesis');
      depth--;
      return value;
    }
    const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(position));
    if (!match) throw new Error('Expected a number');
    position += match[0].length;
    const value = Number(match[0]);
    if (!Number.isFinite(value)) throw new Error('Number is out of range');
    return value;
  };
  const unary = (): number => {
    skip();
    let negative = false;
    while (text[position] === '+' || text[position] === '-') {
      if (text[position++] === '-') negative = !negative;
      skip();
    }
    return (negative ? -1 : 1) * primary();
  };
  const term = (): number => {
    let result = unary();
    while (true) {
      if (consume('*')) result *= unary();
      else if (consume('/')) {
        const divisor = unary();
        if (divisor === 0) throw new Error('Division by zero');
        result /= divisor;
      } else return result;
    }
  };
  const expression = (): number => {
    let result = term();
    while (true) {
      if (consume('+')) result += term();
      else if (consume('-')) result -= term();
      else return result;
    }
  };
  const result = expression();
  skip();
  if (position !== text.length) throw new Error('Unexpected character');
  if (!Number.isFinite(result)) throw new Error('Result is out of range');
  return Object.is(result, -0) ? 0 : result;
}

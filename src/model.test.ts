import { describe, expect, it } from 'vitest';
import { defaultState, parseState } from './model';
describe('saved state', () => {
  it('recovers from corrupt data', () => expect(parseState('{')).toEqual(defaultState()));
  it('filters malformed tasks', () => expect(parseState('{"tasks":[null,{"id":"a","text":"x","done":false}]}').tasks).toHaveLength(1));
});

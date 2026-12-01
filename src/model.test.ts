import { describe, expect, it } from 'vitest';
import { defaultState, parseState } from './model';
describe('saved state', () => {
  it('recovers from corrupt data', () => expect(parseState('{')).toEqual(defaultState()));
  it('filters malformed tasks', () => expect(parseState('{"tasks":[null,{"id":"a","text":"x","done":false}]}').tasks).toHaveLength(1));
});

describe('installed apps', () => {
  it('loads only bounded, valid app records', () => {
    const state = parseState(JSON.stringify({ installedApps: [
      { id: 'app-1', name: 'My app', html: '<p>Hi</p>' },
      { id: 'bad id', name: 'No', html: '' },
      { id: 'app-2', name: '', html: '' },
      { id: 'app-3', name: 'Huge', html: 'a'.repeat(200001) },
    ] }));
    expect(state.installedApps).toHaveLength(1);
    expect(state.installedApps[0].name).toBe('My app');
  });
});

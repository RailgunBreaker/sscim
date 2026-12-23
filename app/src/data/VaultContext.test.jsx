// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { VaultProvider, useVault } from './VaultContext.jsx';
import snapshot from './vault-snapshot.json';

let root, state;
function Reader() {
  state = useVault();
  return null;
}
const response = (payload) => Promise.resolve({ ok: true, json: async () => payload });
const mount = () => act(async () => root.render(<VaultProvider><Reader /></VaultProvider>));
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn());
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  root = createRoot(document.createElement('div'));
});
afterEach(() => {
  act(() => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it.each([null, {}, [], { events: [] }])('labels invalid JSON values as static (%j)', async (payload) => {
  fetch.mockReturnValueOnce(response(payload));
  await mount();
  expect(state.source).toBe('static');
  expect(state.data.EVENTS).toHaveLength(snapshot.events.length);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it.each(['headers', 'body'])('aborts a stalled response while waiting for %s', async (phase) => {
  fetch.mockImplementationOnce((url, { signal }) => {
    const stalled = () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    return phase === 'headers' ? stalled() : Promise.resolve({ ok: true, json: stalled });
  });
  await mount();
  expect(state.status).toBe('loading');
  await act(async () => vi.advanceTimersByTimeAsync(8001));
  expect(state.source).toBe('static');
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
});

it('rejects a live bundle with a duplicate stage dependency', async () => {
  fetch.mockReturnValueOnce(response({ ...snapshot, flowEdges: [...snapshot.flowEdges, snapshot.flowEdges[0]] }));
  await mount();
  expect(state.source).toBe('static');
  expect(state.engine.graphValid).toBe(true);
});

it('reports unresolved facility records even if no section was restored', async () => {
  const bad = { ...snapshot.facilities[0], company: 'unknown-operator' };
  fetch.mockReturnValueOnce(response({ ...snapshot, facilities: [bad] }))
    .mockReturnValueOnce(response({ quotes: {} }));
  await mount();
  expect(state.data.LIVE_GAPS).toMatchObject({ stale: true, dropped: 1, filled: [] });
  expect(state.data.LIVE_GAPS.message).toContain('unknown company');
});

it('preserves the live feed, reports missing facilities and ignores empty quote polls', async () => {
  fetch.mockReturnValueOnce(response({ ...snapshot, facilities: undefined }))
    .mockReturnValueOnce(response({ quotes: {} }));
  await mount();
  expect(state.source).toBe('live');
  expect(state.data.LIVE_GAPS.filled).toContain('facilities');
  expect(state.data.QUOTES).toEqual(snapshot.quotes);
});

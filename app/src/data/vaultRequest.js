// Keep the deadline active while reading the response body too.
export async function fetchVaultJson(url, signal, timeoutMs = 8000) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) abort();
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Vault API returned ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validQuotes(quotes) {
  return record(quotes) && Object.keys(quotes).length > 0
    && Object.values(quotes).every((q) => record(q) && Number.isFinite(q.price) && q.price > 0);
}

// Events cannot be restored by reconcileBundle. Require the live feed and
// core graph before allowing an older server to borrow optional sections.
export function validateLiveBundle(bundle) {
  if (!record(bundle) || !Array.isArray(bundle.events)
      || !bundle.events.every((e) => record(e) && e.id && Number.isFinite(e.daysAgo))
      || !['stages', 'companies', 'countries'].every((key) => Array.isArray(bundle[key])
        && bundle[key].length && bundle[key].every((row) => record(row) && row.id))
      || !Array.isArray(bundle.flowEdges) || !bundle.flowEdges.length || !record(bundle.customers)
      || (bundle.quotes != null && (!record(bundle.quotes)
        || (Object.keys(bundle.quotes).length > 0 && !validQuotes(bundle.quotes))))
      || bundle.events.some((e) => e.references != null && (!Array.isArray(e.references)
        || e.references.some((ref) => !record(ref) || typeof ref.url !== 'string')))) {
    throw new Error('Invalid vault bundle');
  }
}

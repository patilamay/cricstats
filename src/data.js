import { useEffect, useState } from 'react';

const BASE = `${import.meta.env?.BASE_URL ?? '/'}data/`; // import.meta.env is Vite's, so missing in tests
const cache = new Map();

// Tries again when a request is cut off or the server has a hiccup (5xx, 429). A missing file (404) is final.
export async function getJson(url, { fetcher = fetch, waits = [400, 1500] } = {}) {
  for (let i = 0; ; i++) {
    let error;
    try {
      const r = await fetcher(url);
      if (r.ok) return await r.json();
      if (r.status === 404) throw new Error('not-found');
      error = new Error(`HTTP ${r.status}`);
      if (r.status < 500 && r.status !== 429) throw error;
    } catch (e) {
      if (e.message === 'not-found' || e === error) throw e;
      error = e;
    }
    if (i >= waits.length) throw error;
    await new Promise((done) => { setTimeout(done, waits[i]); });
  }
}

export function load(path) {
  if (!cache.has(path)) {
    const p = getJson(BASE + path);
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
}

// useData('meta.json') -> { data, error, loading }. Pass null to skip.
export function useData(path) {
  const [state, setState] = useState({ data: null, error: null, loading: !!path });
  useEffect(() => {
    if (!path) { setState({ data: null, error: null, loading: false }); return undefined; }
    let live = true;
    setState((s) => ({ data: s.path === path ? s.data : null, error: null, loading: true, path }));
    load(path).then(
      (data) => live && setState({ data, error: null, loading: false, path }),
      (error) => live && setState({ data: null, error, loading: false, path }),
    );
    return () => { live = false; };
  }, [path]);
  return state;
}

export const playerShard = (id) => {
  if (/^w\d+$/.test(id)) return `w${Number(id.slice(1)) % 32}`; // Wikipedia-only players
  return /^[0-9a-f]{2}/.test(id) ? id.slice(0, 2) : 'xx';
};

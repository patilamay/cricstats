// Each page's file already holds a plain summary inside #root (see scripts/prerender.js). The app replaces it
// when it starts, so we keep a copy to show while the data loads, or if it can't be loaded. Otherwise a failed
// request leaves a page with nothing on it, which Google files as a "Soft 404".
export function takeSnapshot(root, pathname) {
  const el = root && root.querySelector('.prerendered');
  if (!el) return null;
  const h1 = el.querySelector('h1');
  const html = el.innerHTML;
  return { path: trim(pathname), html, body: h1 ? html.replace(h1.outerHTML, '') : html };
}

const trim = (p) => p.replace(/\/+$/, '') || '/';

const taken = typeof document === 'undefined' ? null : takeSnapshot(document.getElementById('root'), window.location.pathname);

// The copy belongs to the address the visitor arrived at, not to pages they move on to.
export const snapshotFor = (pathname, snap = taken) => (snap && snap.path === trim(pathname) ? snap : null);

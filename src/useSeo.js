import { useEffect } from 'react';
import { DEFAULT_SITE_URL } from './seo.js';

const SITE_URL = (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, '');

function tag(selector, create, attr, value) {
  let el = document.head.querySelector(selector);
  if (value == null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement(create[0]); el.setAttribute(create[1], create[2]); document.head.appendChild(el); }
  el.setAttribute(attr, value);
}

// Sets the browser-tab title and search-engine tags for the current page. Pass null while loading.
// The address leaves out ?filters, so every filtered view counts as the same page.
export function useSeo(seo) {
  const { title, description, path, noindex } = seo || {};
  useEffect(() => {
    if (!title) return;
    const url = noindex || path == null ? null : SITE_URL + path;
    document.title = title;
    tag('meta[name="description"]', ['meta', 'name', 'description'], 'content', description);
    tag('meta[property="og:title"]', ['meta', 'property', 'og:title'], 'content', title);
    tag('meta[property="og:description"]', ['meta', 'property', 'og:description'], 'content', description);
    tag('meta[property="og:url"]', ['meta', 'property', 'og:url'], 'content', url);
    tag('link[rel="canonical"]', ['link', 'rel', 'canonical'], 'href', url);
    tag('meta[name="robots"]', ['meta', 'name', 'robots'], 'content', noindex ? 'noindex' : null);
  }, [title, description, path, noindex]);
}

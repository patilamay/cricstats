// Visitor counts from Cloudflare Web Analytics: no cookies, nothing stored on the visitor's device.
// The token is public (it appears in the page's HTML) and comes from the Cloudflare dashboard, under Web
// Analytics. Empty it to switch the counter off; the privacy page follows.
export const ANALYTICS_TOKEN = '7df2cf0692384c7ca2de8050679070e8';

// The snippet Cloudflare gives, added to every page by vite.config.js. It counts page changes inside the app too.
export function analyticsTag(token = ANALYTICS_TOKEN) {
  if (!token) return '';
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error('ANALYTICS_TOKEN should be the 32-character token from Cloudflare Web Analytics.');
  return `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${token}"}'></script>`;
}

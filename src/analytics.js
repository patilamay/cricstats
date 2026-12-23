// Visitor counts from Cloudflare Web Analytics: no cookies, nothing stored on the visitor's device.
// The token is public (it appears in the page's HTML). While it is empty there is no counter, and the
// privacy page says so. Get it from the Cloudflare dashboard: Web Analytics -> Add a site.
export const ANALYTICS_TOKEN = '';

// The snippet Cloudflare gives, added to every page by vite.config.js. It counts page changes inside the app too.
export function analyticsTag(token = ANALYTICS_TOKEN) {
  if (!token) return '';
  if (!/^[a-f0-9]{32}$/.test(token)) throw new Error('ANALYTICS_TOKEN should be the 32-character token from Cloudflare Web Analytics.');
  return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${token}"}'></script>`;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ANALYTICS_TOKEN } from '../analytics.js';
import { useAuth } from '../auth.jsx';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

export default function Privacy() {
  useSeo(pageSeo('/privacy'));
  const { enabled, user, signIn, deleteAccount } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState(null);

  const doDelete = async () => {
    setStatus('Deleting…');
    try {
      await deleteAccount();
      setStatus('Your account and all your saved conversations have been deleted.');
      setConfirm(false);
    } catch (err) {
      setStatus(`Something went wrong: ${err.message}. Try again in a moment.`);
    }
  };

  return (
    <div className="page prose privacy-page">
      <h1>Privacy and your data</h1>
      <p className="muted">Last updated 23 December 2026</p>
      <p>CricStats is a free hobby site. You can browse every page and ask questions without an account. Signing in is optional and only used to save your Ask conversations.</p>

      <h2>Without an account</h2>
      <ul>
        <li>There are no ads and no tracking cookies, and we never sell data.</li>
        {ANALYTICS_TOKEN
          ? <li>We count visits with Cloudflare Web Analytics, to see which pages people use. It sets no cookies, stores nothing on your device and doesn't follow you to other sites. We only see totals, such as page views, never who you are.</li>
          : <li>We don't use any visitor analytics.</li>}
        <li>Your browser remembers a few choices on your own device, such as light or dark theme, the home page tables you picked and which facts you've seen. They aren't sent to us, and clearing your browser's site data removes them.</li>
        <li>When you type a question on the <Link to="/ask">Ask</Link> page, the question, earlier questions in the same conversation and the first rows of the answer are sent to Anthropic's Claude model to work out the query and write the answer sentence. Without an account, this site doesn't store them. Please don't type in personal information. Your internet address is used briefly to limit how many questions can be asked per minute.</li>
      </ul>

      {enabled && (
        <>
          <h2>If you sign in with Google</h2>
          <ul>
            <li>We store your name, email address and Google profile picture, so the site can show who is signed in.</li>
            <li>We store the conversations you have on the Ask page: your questions, the answers and the tables shown, until you delete them.</li>
            <li>Only you can see your conversations. They're kept in a Supabase database, protected so that each account can only read its own.</li>
            <li>We never see your Google password, and we don't use your email for anything else or share it with anyone.</li>
            <li>You can rename or delete any conversation from the Ask page, and delete your whole account below.</li>
          </ul>

          <h2>Delete your account</h2>
          {user ? (
            <>
              <p>This permanently deletes your account and every saved conversation. It can't be undone. You can still use the site as a guest, or sign in again later to start fresh.</p>
              {!confirm ? (
                <button type="button" className="btn danger" onClick={() => { setConfirm(true); setStatus(null); }}>Delete my account</button>
              ) : (
                <p className="confirm-row">
                  <span>Delete {user.email || 'your account'} and all conversations?</span>
                  <button type="button" className="btn danger" onClick={doDelete}>Yes, delete everything</button>
                  <button type="button" className="btn" onClick={() => setConfirm(false)}>Cancel</button>
                </p>
              )}
            </>
          ) : (
            <p>{status ? '' : 'You are not signed in. '}{!status && <button type="button" className="linkish" onClick={signIn}>Sign in</button>}{!status && ' to manage or delete your account.'}</p>
          )}
          {status && <p className="notice" role="status">{status}</p>}
        </>
      )}

      <h2>Companies that help run the site</h2>
      <p>Like any website, these services see your internet address and basic browser details when your browser contacts them. Each handles them under its own privacy policy, and they may process data outside your country.</p>
      <ul>
        <li><a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub</a> hosts the pages.</li>
        <li><a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> passes on Ask questions{ANALYTICS_TOKEN && ', counts visits'} and forwards email sent to us.</li>
        <li><a href="https://www.anthropic.com/legal/privacy">Anthropic</a> provides the AI behind Ask. It gets your question from our server, not your internet address.</li>
        <li><a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy">Wikimedia</a> serves the player photos.</li>
        {enabled && <li><a href="https://supabase.com/privacy">Supabase</a> handles sign-in and stores saved conversations, and <a href="https://policies.google.com/privacy">Google</a> confirms who you are if you sign in.</li>}
      </ul>

      <h2>Your choices</h2>
      <p>You can use the site without signing in. If you do sign in, you can see and delete your saved conversations and account yourself. Depending on where you live, you may also have legal rights to ask for a copy of your data, or to have it corrected or deleted.</p>

      <h2>Changes</h2>
      <p>If what we collect changes, this page will change too, with a new date at the top. See also the <Link to="/terms">terms of use</Link>.</p>

      <h2 id="contact">Contact</h2>
      <p>For privacy or copyright requests, or any question, email <a href="mailto:hello@askcricstats.com">hello@askcricstats.com</a>. We use your email address only to reply to you. To report a wrong stat or a bug, you can also open an issue on <a href="https://github.com/patilamay/cricstats/issues">GitHub</a>; issues are public, so please leave out personal details.</p>
    </div>
  );
}

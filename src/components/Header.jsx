import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import PlayerSearch from './PlayerSearch.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { useAuth } from '../auth.jsx';

function Account() {
  const { enabled, ready, user, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  if (!enabled) return null;
  if (!ready) return <span className="account placeholder" aria-hidden="true" />;
  if (!user) return <button type="button" className="account signin" onClick={signIn}>Sign in</button>;
  const initial = (user.name || '?').trim().charAt(0).toUpperCase();
  return (
    <div className="account" ref={ref}>
      <button type="button" className="avatar-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} title={user.name}>
        {user.avatar ? <img src={user.avatar} alt="" referrerPolicy="no-referrer" /> : <span>{initial}</span>}
        <span className="visually-hidden">Account menu for {user.name}</span>
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <p className="account-who"><strong>{user.name}</strong>{user.email && user.email !== user.name && <span>{user.email}</span>}</p>
          <Link role="menuitem" to="/ask" onClick={() => setOpen(false)}>Your conversations</Link>
          <Link role="menuitem" to="/privacy" onClick={() => setOpen(false)}>Privacy and your data</Link>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); signOut(); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}

const SECTIONS = [['/ask', 'Ask'], ['/results', 'Results'], ['/series', 'Results'], ['/stats', 'Stats'], ['/players', 'Players'], ['/player', 'Players'], ['/match', 'Results'], ['/glossary', 'Glossary'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms']];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpen(false);
  // On phones the menu button names the section you're in, so you always know where you are.
  const section = SECTIONS.find(([path]) => pathname === path || pathname.startsWith(`${path}/`))?.[1] || null;
  // Close the menu whenever the page changes (links, back button, search results).
  useEffect(() => { setOpen(false); }, [pathname]);
  // Lets sticky things below (like the Results day headings) sit just under the header.
  const headerRef = useRef(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <header className="site-header" ref={headerRef}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="header-inner">
        <Link to="/" className="wordmark" onClick={close}>
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect className="bar" x="8" y="34" width="11" height="24" rx="3" />
            <rect className="bar" x="26.5" y="25" width="11" height="33" rx="3" />
            <rect className="bar" x="45" y="18" width="11" height="40" rx="3" />
            <circle className="ball" cx="50.5" cy="8" r="6.5" />
          </svg>
          <span className="wordmark-text">CricStats</span>
        </Link>
        <button className="menu-toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">{open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3.5 6h13M3.5 10h13M3.5 14h13" />}</svg>
          <span>{open ? 'Close' : section || 'Menu'}</span>
          {!open && section && <span className="visually-hidden">: open menu</span>}
        </button>
        <nav id="site-nav" className={open ? 'open' : ''} aria-label="Main">
          <NavLink to="/ask" onClick={close}>Ask</NavLink>
          <NavLink to="/results" onClick={close} className={() => (pathname.startsWith('/results') || pathname.startsWith('/series') ? 'active' : '')}>Results</NavLink>
          <NavLink to="/stats/test-m" onClick={close} className={() => (pathname.startsWith('/stats/') ? 'active' : '')}>Stats</NavLink>
          <NavLink to="/players" onClick={close}>Players</NavLink>
          <NavLink to="/glossary" onClick={close}>Glossary</NavLink>
          <NavLink to="/about" onClick={close}>About</NavLink>
          <ThemeToggle inline />
        </nav>
        {pathname !== '/' && pathname !== '/ask' && <PlayerSearch onPick={close} placeholder="Search or ask" />}
        <ThemeToggle />
        <Account />
      </div>
    </header>
  );
}

import {createContext, useContext, useEffect, useLayoutEffect, useRef} from 'react';
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import { useData } from './data.js';
import Header from './components/Header.jsx';
import { AuthProvider } from './auth.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Stats from './pages/Stats.jsx';
import Player from './pages/Player.jsx';
import Match from './pages/Match.jsx';
import Results from './pages/Results.jsx';
import Series from './pages/Series.jsx';
import Players from './pages/Players.jsx';
import Glossary from './pages/Glossary.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';
import BackToTop from './components/BackToTop.jsx';
import { lazy, Suspense } from 'react';

const Ask = lazy(() => import('./pages/Ask.jsx'));
const Privacy = lazy(() => import('./pages/Privacy.jsx'));
const Terms = lazy(() => import('./pages/Terms.jsx'));

const MetaContext = createContext(null);
export const useMeta = () => useContext(MetaContext);
export const useComp = (id) => {
  const meta = useMeta();
  return meta && meta.competitions.find((c) => c.id === id);
};

// A new page starts at the top. Back and Forward return to where you were on the page.
const placeKey = (key) => `cricstats.y.${key}`;
const savePlace = (key) => { try { sessionStorage.setItem(placeKey(key), String(Math.round(window.scrollY))); } catch { /* storage unavailable */ } };
const readPlace = (key) => { try { return Number(sessionStorage.getItem(placeKey(key))) || 0; } catch { return 0; } };

function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const now = useRef(key);
  useLayoutEffect(() => { now.current = key; }, [key]);
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    let wait = 0;
    const save = () => { clearTimeout(wait); const k = now.current; wait = setTimeout(() => { if (k === now.current) savePlace(k); }, 80); };
    window.addEventListener('scroll', save, { passive: true });
    return () => { clearTimeout(wait); window.removeEventListener('scroll', save); };
  }, []);
  useEffect(() => {
    const y = type === 'POP' ? readPlace(key) : 0;
    window.scrollTo(0, y);
    if (y) { // the page may still be loading, so wait until it is long enough
      let tries = 0;
      const timer = setInterval(() => {
        const long = document.documentElement.scrollHeight >= y + window.innerHeight;
        if (long) window.scrollTo(0, y);
        if (long || ++tries > 60) clearInterval(timer);
      }, 50);
      const stop = () => clearInterval(timer);
      window.addEventListener('wheel', stop, { once: true, passive: true });
      window.addEventListener('touchstart', stop, { once: true, passive: true });
      return () => { stop(); window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); };
    }
    if (!hash) return undefined;
    // Links to a section (/about#credits): the page may still be loading, so look for it for a few seconds.
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView();
      if (el || ++tries > 60) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { data: meta, error } = useData('meta.json');

  return (
    <AuthProvider>
    <MetaContext.Provider value={meta}>
      <ScrollToTop />
      <Header />
      <main id="main">
        {error ? (
          <div className="page">
            <p className="notice">The stats could not be loaded. Check your connection and reload the page.</p>
          </div>
        ) : !meta ? (
          <div className="page"><p className="loading">Loading stats…</p></div>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/stats/:comp" element={<Stats />} />
            <Route path="/stats/:comp/:tab" element={<Stats />} />
            <Route path="/players" element={<Players />} />
            <Route path="/player/:id" element={<Player />} />
            <Route path="/results" element={<Results />} />
            <Route path="/series" element={<Series />} />
            <Route path="/series/:id" element={<Series />} />
            <Route path="/match/:id" element={<Match />} />
            <Route path="/ask" element={<Suspense fallback={<div className="page"><p className="loading">Loading…</p></div>}><Ask /></Suspense>} />
            <Route path="/privacy" element={<Suspense fallback={<div className="page"><p className="loading">Loading…</p></div>}><Privacy /></Suspense>} />
            <Route path="/terms" element={<Suspense fallback={<div className="page"><p className="loading">Loading…</p></div>}><Terms /></Suspense>} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>
      <BackToTop />
      <Footer />
    </MetaContext.Provider>
    </AuthProvider>
  );
}

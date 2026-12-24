import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GLOSSARY } from '../glossary.js';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

// One group at a time, one line a term. Searching looks through every group.
const Terms = ({ list }) => (
  <dl className="gl-list">
    {list.map((t) => <div key={t.term}><dt>{t.term}</dt><dd>{t.definition}</dd></div>)}
  </dl>
);

export default function Glossary() {
  useSeo(pageSeo('/glossary'));
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const group = GLOSSARY.find((x) => x.key === params.get('g')) || GLOSSARY[0];
  const s = q.trim().toLowerCase();
  const rank = (t) => (t.term.toLowerCase().startsWith(s) ? 0 : `${t.term} ${t.also || ''}`.toLowerCase().includes(s) ? 1 : t.definition.toLowerCase().includes(s) ? 2 : 3);
  const found = s ? GLOSSARY.flatMap((x) => x.terms).filter((t) => rank(t) < 3).sort((a, b) => rank(a) - rank(b)) : null;
  return (
    <div className="page glossary-page">
      <header className="stats-band gl-band">
        <h1>Glossary</h1>
        <label className="gl-search">
          <span className="visually-hidden">Search the glossary</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a term" />
        </label>
        <div className="gl-groups" role="group" aria-label="Kind of term">
          {GLOSSARY.map((x) => (
            <button key={x.key} type="button" aria-pressed={!s && x === group} onClick={() => { setQ(''); setParams(x === GLOSSARY[0] ? {} : { g: x.key }, { replace: true }); }}>{x.name}</button>
          ))}
        </div>
      </header>
      <p className="visually-hidden" role="status">{found ? `${found.length} terms found` : `${group.name}: ${group.terms.length} terms`}</p>
      {found && !found.length ? <p className="notice">No terms match “{q.trim()}”.</p> : <Terms list={found || group.terms} />}
    </div>
  );
}

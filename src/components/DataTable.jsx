import { useEffect, useMemo, useRef, useState } from 'react';
import { places } from '../lists.js';
import { useNarrow } from '../useNarrow.js';

// columns: { key, label, title?, get(row) -> sortable value, render?(row), text? (left-aligned), desc? (sort high→low first),
//            under?(row) (on phones: shown under the first column, instead of having its own) }
// focus: key of a row to pick out; the table opens on its page and follows it as the sorting changes.
// above(sort key, focused row): shown over the table. onSort(key): told when the reader sorts by something else.
export default function DataTable({ rows, columns: allColumns, initialSort, pageSize = 50, rowKey = (r) => r.id, rank = true, caption, emptyText = 'Nothing to show.', noun = 'rows', focus, above, onSort: tell }) {
  const [sort, setSort] = useState(initialSort || { key: allColumns[0].key, desc: true });
  const [page, setPage] = useState(0);
  const narrow = useNarrow();
  // On phones the table's main number (what it's first sorted by) comes straight after the name, so it's
  // on screen without scrolling sideways.
  const main = initialSort && initialSort.key;
  const under = narrow ? allColumns.filter((c) => c.under) : [];
  const columns = narrow
    ? [allColumns[0], ...allColumns.slice(1).filter((c) => c.key === main), ...allColumns.slice(1).filter((c) => c.key !== main && !c.under)]
    : allColumns;

  useEffect(() => { if (initialSort) setSort(initialSort); }, [initialSort && initialSort.key, initialSort && initialSort.desc]); // eslint-disable-line react-hooks/exhaustive-deps

  const col = allColumns.find((c) => c.key === sort.key) || allColumns[0];
  const sorted = useMemo(() => {
    const dir = sort.desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      const va = col.get(a);
      const vb = col.get(b);
      if (va == null && vb == null) return 0;
      if (va == null) return 1; // blanks always last
      if (vb == null) return -1;
      if (typeof va === 'string') return va.localeCompare(vb) * dir;
      return (va - vb) * dir;
    });
  }, [rows, col, sort.desc]);

  const at = focus ? sorted.findIndex((r) => String(rowKey(r)) === focus) : -1;
  const rankOf = useMemo(() => (rank ? places(sorted, col.get) : []), [rank, sorted, col]);
  useEffect(() => { setPage(at < 0 ? 0 : Math.floor(at / pageSize)); }, [rows, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once, on arrival: bring the row on screen if it's further down.
  const focusRow = useRef(null);
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current || !focusRow.current) return undefined;
    const frame = requestAnimationFrame(() => {
      if (!focusRow.current) return;
      shown.current = true;
      const box = focusRow.current.getBoundingClientRect();
      if (box.bottom > window.innerHeight - 20) window.scrollBy(0, box.top - window.innerHeight / 2);
    });
    return () => cancelAnimationFrame(frame);
  });

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const view = sorted.slice(page * pageSize, page * pageSize + pageSize);

  const onSort = (c) => {
    if (tell) tell(c.key);
    if (c.key === sort.key) setSort({ key: c.key, desc: !sort.desc });
    else setSort({ key: c.key, desc: c.desc !== false && !c.text });
  };

  return (
    <>
    {above && above(sort.key, sorted[at])}
    <div className="table-wrap">
      <table className="data">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {rank && <th scope="col" className="num rank">#</th>}
            {columns.map((c, k) => {
              const active = c.key === sort.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={`${k === 0 ? 'stick ' : ''}${c.text ? 'text' : 'num'}${active ? ' sorted' : ''}`}
                  aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'}
                >
                  <button type="button" onClick={() => onSort(c)} title={c.title || `Sort by ${c.label}`}>
                    {c.label}
                    <span className="sort-mark" aria-hidden="true">{active ? (sort.desc ? '▾' : '▴') : ''}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {view.map((r, i) => (
            <tr key={rowKey(r)} ref={page * pageSize + i === at ? focusRow : undefined} className={page * pageSize + i === at ? 'row-on' : undefined}>
              {rank && <td className="num rank">{rankOf[page * pageSize + i]}</td>}
              {columns.map((c, k) => (
                <td key={c.key} className={`${k === 0 ? 'stick ' : ''}${c.text ? 'text' : 'num'}${c.key === sort.key ? ' sorted' : ''}`}>
                  {c.render ? c.render(r) : c.get(r) ?? '–'}
                  {k === 0 && under.map((u) => <span key={u.key} className="under">{u.under(r)}</span>)}
                </td>
              ))}
            </tr>
          ))}
          {!view.length && (
            <tr><td colSpan={columns.length + (rank ? 1 : 0)} className="empty">{emptyText}</td></tr>
          )}
        </tbody>
      </table>
      {pages > 1 && (
        <div className="pager">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1} of {pages} <span className="muted">({sorted.length.toLocaleString('en-GB')} {noun})</span></span>
          <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
    </>
  );
}

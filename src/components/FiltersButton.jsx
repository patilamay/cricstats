// On phones the filters are folded away behind this button; larger screens show them all (see .filters-btn in styles.css).
// n: how many are in use.
export default function FiltersButton({ open, onToggle, n, controls }) {
  return (
    <button type="button" className={`filters-btn${open ? ' on' : ''}`} aria-expanded={open} aria-controls={controls} onClick={onToggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
      Filters{n > 0 && <b aria-label={`${n} in use`}>{n}</b>}
    </button>
  );
}

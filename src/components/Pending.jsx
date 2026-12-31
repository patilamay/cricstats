import { snapshotFor } from '../snapshot.js';

// Stands in for something still loading, or that could not be loaded (`error`). Shows the page's plain summary
// if this is the page the visitor arrived at. `page`: takes the place of the whole page, heading included.
export default function Pending({ page = false, error = false, children }) {
  const snap = snapshotFor(window.location.pathname);
  const note = <p className="notice">This is a short summary. Reload the page for the full version.</p>;
  const message = <p className={error ? 'notice' : 'loading'} role={error ? 'alert' : undefined}>{children}</p>;
  const plain = snap && <div dangerouslySetInnerHTML={{ __html: page ? snap.html : snap.body }} />;
  const content = plain ? <>{plain}{error && note}</> : message;
  return page ? <div className="page">{content}</div> : content;
}

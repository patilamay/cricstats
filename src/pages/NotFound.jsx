import { Link } from 'react-router-dom';
import { NOT_FOUND } from '../seo.js';
import { useSeo } from '../useSeo.js';

export default function NotFound() {
  useSeo(NOT_FOUND);
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p>There's nothing at this address. Try the <Link to="/">home page</Link> or search for a player above.</p>
    </div>
  );
}

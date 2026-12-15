import { Link } from 'react-router-dom';

/** KAAMLY wordmark with the "K" tile. */
export default function Logo({ to = '/', showText = true }) {
  return (
    <Link to={to} className="logo" aria-label="KAAMLY home">
      <span className="logo-mark" aria-hidden="true">
        K
      </span>
      {showText && <span className="logo-text">KAAMLY</span>}
    </Link>
  );
}

import { Loader2 } from 'lucide-react';

/** Full-block loading state used while API data is fetching. */
export function Loader({ label = 'Loading…', compact = false }) {
  return (
    <div className={`loader ${compact ? 'loader-compact' : ''}`} role="status">
      <Loader2 className="spin" size={26} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** Skeleton rows for cards and tables. */
export function SkeletonCard({ count = 3 }) {
  return (
    <div className="skeleton-grid">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-card" aria-hidden="true">
          <div className="skeleton-line w-60" />
          <div className="skeleton-line w-90" />
          <div className="skeleton-line w-40" />
          <div className="skeleton-line w-70" />
        </div>
      ))}
    </div>
  );
}

export default Loader;

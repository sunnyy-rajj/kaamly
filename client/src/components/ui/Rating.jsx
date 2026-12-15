import { Star } from 'lucide-react';

/** Read-only star rating with optional count. */
export function RatingStars({ value = 0, size = 15, showValue = true, count }) {
  const rounded = Math.round(Number(value) || 0);

  if (!value) {
    return <span className="rating rating-empty">No reviews yet</span>;
  }

  return (
    <span className="rating">
      <span className="rating-stars" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={star <= rounded ? 'star-filled' : 'star-empty'}
            aria-hidden="true"
          />
        ))}
      </span>
      {showValue && <strong>{Number(value).toFixed(1)}</strong>}
      {typeof count === 'number' && <span className="rating-count">({count})</span>}
    </span>
  );
}

/** Clickable 1-5 star input used in review forms. */
export function RatingInput({ value, onChange, id }) {
  return (
    <div className="rating-input" id={id} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="rating-input-star"
          onClick={() => onChange(star)}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          aria-checked={value === star}
          role="radio"
        >
          <Star size={30} className={star <= value ? 'star-filled' : 'star-empty'} />
        </button>
      ))}
    </div>
  );
}

export default RatingStars;

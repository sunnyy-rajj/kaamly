import { initials } from '../../utils/format.js';

/** Profile photo with an initials fallback. size: sm | md | lg */
export default function Avatar({ src, name = '', size = 'md', square = false }) {
  const className = `avatar avatar-${size} ${square ? 'avatar-square' : ''}`.trim();

  if (src) {
    return <img src={src} alt={name} className={className} loading="lazy" />;
  }

  return (
    <span className={className} aria-hidden="true">
      {initials(name) || '?'}
    </span>
  );
}

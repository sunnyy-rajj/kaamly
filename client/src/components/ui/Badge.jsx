const STATUS_TONE = {
  open: 'badge-green',
  active: 'badge-green',
  accepted: 'badge-green',
  verified: 'badge-green',
  completed: 'badge-blue',
  pending: 'badge-amber',
  withdrawn: 'badge-slate',
  closed: 'badge-slate',
  unverified: 'badge-slate',
  blocked: 'badge-red',
  rejected: 'badge-red',
  dismissed: 'badge-slate',
  resolved: 'badge-green',
};

/** Small status pill. `tone` wins over `status` when both are given. */
export default function Badge({ children, status, tone, className = '', icon: Icon }) {
  const toneClass = tone || STATUS_TONE[status] || 'badge-slate';
  return (
    <span className={`badge ${toneClass} ${className}`.trim()}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  );
}

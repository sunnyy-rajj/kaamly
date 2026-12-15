/** Dashboard statistic card: icon, label and number. */
export default function StatCard({ label, value, icon: Icon, tone = 'blue', hint, to }) {
  const content = (
    <>
      <span className={`stat-icon stat-icon-${tone}`}>{Icon && <Icon size={20} />}</span>
      <div>
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </>
  );

  if (to) {
    return (
      <a className="stat-card stat-card-link" href={to}>
        {content}
      </a>
    );
  }

  return <div className="stat-card">{content}</div>;
}

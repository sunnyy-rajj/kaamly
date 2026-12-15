import { Inbox } from 'lucide-react';

/** Friendly placeholder for empty lists. */
export default function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ICONS = { error: AlertCircle, success: CheckCircle2, info: Info };

/** Inline message block for errors, success confirmations and hints. */
export default function Alert({ type = 'info', title, children, onClose }) {
  const Icon = ICONS[type] || Info;

  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={19} aria-hidden="true" />
      <div className="alert-content">
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onClose && (
        <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Dismiss">
          <X size={16} />
        </button>
      )}
    </div>
  );
}

import { X } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  title = 'Delete reading?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 390 }}>
        <div className="modal-header">
          <h3 id="confirm-modal-title" className="modal-title">
            {title}
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
          {message}
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

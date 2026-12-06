import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleCancel(e) {
    e.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby={titleId}
      onCancel={handleCancel}
    >
      <div className="dialog-head">
        <h2 id={titleId} style={{ fontSize: '1.1rem' }}>
          {title}
        </h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-body">
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>{message}</p>
      </div>
      <div className="dialog-foot">
        <button
          type="button"
          className="btn btn-secondary"
          autoFocus
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ToastRegion() {
  const { toasts, dismissToast } = useStore();

  return (
    <div
      className="toast-stack"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: '#fff', minBlockSize: '28px', padding: '0.2rem' }}
            aria-label="Dismiss notification"
            onClick={() => dismissToast(toast.id)}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

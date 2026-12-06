import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, XCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_BADGE = {
  Pending: 'badge-warning',
  Processing: 'badge-primary',
  Shipped: 'badge-primary',
  Delivered: 'badge-success',
  Cancelled: 'badge-danger',
};

export default function OrdersPage() {
  const { notify } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await apiRequest('/orders/my');
      setOrders(res.orders || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function confirmCancelOrder() {
    if (!cancelTarget) return;
    try {
      const res = await apiRequest(`/orders/${cancelTarget._id}/cancel`, {
        method: 'PATCH',
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === cancelTarget._id ? res.order : o))
      );
      notify(res.message, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="container">
      <h1 style={{ fontSize: '1.65rem', marginBottom: '1.25rem' }}>My Orders</h1>

      {loading ? (
        <div className="card card-pad">Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <Package size={36} color="var(--text-muted)" style={{ marginInline: 'auto', marginBottom: '0.5rem' }} />
          <h2>No orders placed yet</h2>
          <p style={{ color: 'var(--text-muted)', marginBlock: '0.5rem 1.25rem' }}>
            Once you place an order, you can track its delivery status here.
          </p>
          <Link to="/" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((order) => (
            <article key={order._id} className="card card-pad">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  paddingBottom: '0.85rem',
                  borderBottom: '1px solid var(--border)',
                  marginBottom: '0.85rem',
                }}
              >
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>{order.orderNumber}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })} · {order.paymentMethod}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span className={`badge ${STATUS_BADGE[order.status] || 'badge-neutral'}`}>
                    {order.status}
                  </span>
                  {order.status === 'Pending' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCancelTarget(order)}
                    >
                      <XCircle size={14} aria-hidden="true" />
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.85rem' }}>
                {order.items.map((item, idx) => (
                  <div
                    key={`${order._id}-${idx}`}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}
                  >
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border)',
                  fontSize: '0.88rem',
                  color: 'var(--text-muted)',
                }}
              >
                <span>
                  Ship to: {order.shippingAddress.fullName}, {order.shippingAddress.street},{' '}
                  {order.shippingAddress.city}, {order.shippingAddress.state}
                </span>
                <span style={{ color: 'var(--text)', fontSize: '1rem' }}>
                  {order.discount > 0 && (
                    <span style={{ color: 'var(--success)', marginInlineEnd: '0.6rem', fontSize: '0.85rem' }}>
                      (Saved ₹{order.discount})
                    </span>
                  )}
                  <strong>Total: ₹{order.totalAmount.toLocaleString('en-IN')}</strong>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        message={`Are you sure you want to cancel order ${cancelTarget?.orderNumber}? Product stock will be restored immediately.`}
        confirmLabel="Yes, Cancel Order"
        danger
        onConfirm={confirmCancelOrder}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}

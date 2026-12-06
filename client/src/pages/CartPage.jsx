import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ShoppingCart, ArrowRight, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ConfirmDialog from '../components/ConfirmDialog';

export default function CartPage() {
  const {
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    notify,
  } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);

  async function handleQtyChange(productId, nextQty) {
    try {
      await updateCartQuantity(productId, nextQty);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h1 style={{ fontSize: '1.65rem' }}>Shopping Cart</h1>
        {cart.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={15} aria-hidden="true" />
            Clear Cart
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <ShoppingCart size={36} color="var(--text-muted)" style={{ marginInline: 'auto', marginBottom: '0.5rem' }} />
          <h2>Your cart is empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBlock: '0.5rem 1.25rem' }}>
            Explore our catalog and add items you love.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="two-col-layout">
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {cart.map(({ product, quantity }) => (
              <div
                key={product._id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minInlineSize: '220px', flex: 1 }}>
                  <img
                    src={product.imageUrl || '/products/headphones.jpg'}
                    alt={product.name}
                    style={{ inlineSize: '72px', blockSize: '60px', objectFit: 'cover', borderRadius: '0.5rem' }}
                  />
                  <div>
                    <Link to={`/products/${product._id}`} style={{ fontWeight: 700 }}>
                      {product.name}
                    </Link>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      ₹{product.price.toLocaleString('en-IN')} each
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Decrease quantity of ${product.name}`}
                    onClick={() => handleQtyChange(product._id, quantity - 1)}
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <span style={{ minInlineSize: '2rem', textAlign: 'center', fontWeight: 600 }}>
                    {quantity}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Increase quantity of ${product.name}`}
                    disabled={quantity >= product.stock}
                    onClick={() => handleQtyChange(product._id, quantity + 1)}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <strong>₹{(product.price * quantity).toLocaleString('en-IN')}</strong>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={`Remove ${product.name} from cart`}
                    onClick={() => removeFromCart(product._id)}
                  >
                    <Trash2 size={16} color="var(--danger)" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="card card-pad">
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Order Summary</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
              <strong>₹{cartSubtotal.toLocaleString('en-IN')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Estimated Tax (5%)</span>
              <span>₹{Math.round(cartSubtotal * 0.05).toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid var(--border)', marginBottom: '1.25rem', fontSize: '1.15rem' }}>
              <strong>Estimated Total</strong>
              <strong>₹{(cartSubtotal + Math.round(cartSubtotal * 0.05)).toLocaleString('en-IN')}</strong>
            </div>
            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%' }}>
              Proceed to Checkout
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Clear shopping cart?"
        message="This will remove all items currently in your cart."
        confirmLabel="Clear Cart"
        danger
        onConfirm={() => clearCart().then(() => notify('Cart cleared.'))}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}

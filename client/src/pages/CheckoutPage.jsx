import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tag, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, cartSubtotal, refreshStore, notify } = useStore();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (cart.length === 0) {
    return (
      <div className="container">
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <h2>No items to check out</h2>
          <p style={{ color: 'var(--text-muted)' }}>Add products to your cart before checking out.</p>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
            Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  const taxable = Math.max(0, cartSubtotal - discount);
  const tax = Math.round(taxable * 0.05);
  const totalAmount = taxable + tax;

  async function handleApplyCoupon() {
    setCouponError('');
    if (!couponInput.trim()) {
      setCouponError('Please enter a promo code.');
      return;
    }
    try {
      const res = await apiRequest('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      setAppliedCoupon(res.coupon.code);
      setDiscount(res.discount);
      notify(res.message, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      setDiscount(0);
      setCouponError(err.message);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setDiscount(0);
    setCouponInput('');
    setCouponError('');
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress,
          paymentMethod,
          couponCode: appliedCoupon || undefined,
        }),
      });
      await refreshStore();
      notify(res.message, 'success');
      navigate('/orders');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <h1 style={{ fontSize: '1.65rem', marginBottom: '1.25rem' }}>Checkout</h1>

      <div className="two-col-layout">
        <form className="card card-pad" onSubmit={handlePlaceOrder} aria-labelledby="shipping-heading">
          <h2 id="shipping-heading" style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
            Shipping &amp; Payment
          </h2>

          {formError && <div className="alert-error" role="alert">{formError}</div>}

          <div className="form-group">
            <label htmlFor="ship-name">Full name *</label>
            <input
              id="ship-name"
              name="fullName"
              type="text"
              className="input"
              required
              autoComplete="name"
              value={shippingAddress.fullName}
              onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="ship-phone">Phone number *</label>
            <input
              id="ship-phone"
              name="phone"
              type="tel"
              className="input"
              required
              minLength={8}
              autoComplete="tel"
              inputMode="tel"
              placeholder="e.g. 9876543210"
              value={shippingAddress.phone}
              onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="ship-street">Street address *</label>
            <textarea
              id="ship-street"
              name="street"
              className="textarea"
              required
              autoComplete="street-address"
              placeholder="House / Flat no., Building, Street"
              value={shippingAddress.street}
              onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label htmlFor="ship-city">City *</label>
              <input
                id="ship-city"
                name="city"
                type="text"
                className="input"
                required
                autoComplete="address-level2"
                value={shippingAddress.city}
                onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="ship-state">State *</label>
              <input
                id="ship-state"
                name="state"
                type="text"
                className="input"
                required
                autoComplete="address-level1"
                value={shippingAddress.state}
                onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="ship-zip">Postal code (optional)</label>
            <input
              id="ship-zip"
              name="postalCode"
              type="text"
              className="input"
              autoComplete="postal-code"
              inputMode="numeric"
              value={shippingAddress.postalCode}
              onChange={(e) => setShippingAddress({ ...shippingAddress, postalCode: e.target.value })}
            />
          </div>

          <fieldset style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', marginBottom: '1.25rem' }}>
            <legend style={{ fontWeight: 600, paddingInline: '0.4rem' }}>Payment Method</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              {[
                { value: 'COD', label: 'Cash on Delivery' },
                { value: 'CARD_DEMO', label: 'Credit / Debit Card (Demo)' },
                { value: 'UPI_DEMO', label: 'UPI Instant Pay (Demo)' },
              ].map((opt) => (
                <label key={opt.value} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.value}
                    checked={paymentMethod === opt.value}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            <CheckCircle2 size={18} aria-hidden="true" />
            {submitting ? 'Placing Order...' : `Place Order — ₹${totalAmount.toLocaleString('en-IN')}`}
          </button>
        </form>

        <aside className="card card-pad">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Order Summary</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
            {cart.map(({ product, quantity }) => (
              <div key={product._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span>
                  {product.name} × {quantity}
                </span>
                <strong>₹{(product.price * quantity).toLocaleString('en-IN')}</strong>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label htmlFor="promo-code">Promo Code (try SAVE15 or WELCOME200)</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="promo-code"
                type="text"
                className="input"
                placeholder="Enter code"
                value={couponInput}
                disabled={Boolean(appliedCoupon)}
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              />
              {appliedCoupon ? (
                <button type="button" className="btn btn-secondary" onClick={removeCoupon}>
                  Remove
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={handleApplyCoupon}>
                  <Tag size={15} aria-hidden="true" />
                  Apply
                </button>
              )}
            </div>
            {couponError && <span className="field-error">{couponError}</span>}
            {appliedCoupon && (
              <span style={{ color: 'var(--success)', fontSize: '0.85rem', fontWeight: 600 }}>
                Applied {appliedCoupon} (-₹{discount.toLocaleString('en-IN')})
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
              <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>Promo Discount ({appliedCoupon})</span>
                <span>-₹{discount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Tax (5% GST)</span>
              <span>₹{tax.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border)' }}>
              <strong>Total</strong>
              <strong>₹{totalAmount.toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

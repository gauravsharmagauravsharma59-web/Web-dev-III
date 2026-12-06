import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, ShoppingCart, Star, MessageSquare } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist, notify } = useStore();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/products/${id}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews || []);
      })
      .catch((err) => {
        notify(err.message, 'error');
      })
      .finally(() => setLoading(false));
  }, [id, notify]);

  if (loading) {
    return (
      <div className="container">
        <div className="card card-pad">Loading product details...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container">
        <div className="card card-pad">
          <h2>Product not found</h2>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const saved = isInWishlist(product._id);

  async function handleAdd() {
    if (!isAuthenticated) {
      notify('Please log in to add items to your cart.', 'error');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product._id, quantity);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleWishlist() {
    if (!isAuthenticated) {
      notify('Please log in to save to wishlist.', 'error');
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(product._id);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiRequest(`/products/${product._id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: Number(rating), comment }),
      });
      setProduct((prev) => ({
        ...prev,
        rating: res.product.rating,
        numReviews: res.product.numReviews,
      }));
      setReviews(res.reviews || []);
      setComment('');
      notify('Review posted!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="container">
      <Link
        to="/"
        className="btn btn-ghost btn-sm"
        style={{ marginBottom: '1rem' }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to catalog
      </Link>

      <div className="card card-pad two-col-layout" style={{ marginBottom: '1.75rem' }}>
        <div className="product-img-wrap" style={{ borderRadius: 'var(--radius-md)' }}>
          <img
            src={product.imageUrl || '/products/headphones.jpg'}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = '/products/headphones.jpg';
            }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
            <span className="badge badge-primary">{product.category?.name || 'General'}</span>
            <span className="badge badge-neutral">{product.brand}</span>
            {product.stock > 0 ? (
              <span className="badge badge-success">{product.stock} in stock</span>
            ) : (
              <span className="badge badge-danger">Out of stock</span>
            )}
          </div>

          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.6rem' }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
            <Star size={18} fill="#eab308" color="#eab308" aria-hidden="true" />
            <strong>{product.rating ? product.rating.toFixed(1) : 'No ratings yet'}</strong>
            <span>({product.numReviews} review{product.numReviews === 1 ? '' : 's'})</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginBottom: '1rem' }}>
            <span style={{ fontSize: '1.85rem', fontWeight: 800 }}>
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice > product.price && (
              <span className="price-old" style={{ fontSize: '1.1rem' }}>
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {product.description}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <label htmlFor="detail-qty" className="visually-hidden">
              Quantity
            </label>
            <input
              id="detail-qty"
              type="number"
              min="1"
              max={Math.max(1, product.stock)}
              className="input"
              style={{ inlineSize: '90px' }}
              value={quantity}
              disabled={product.stock === 0}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            />

            <button
              type="button"
              className="btn btn-primary"
              disabled={product.stock === 0}
              onClick={handleAdd}
            >
              <ShoppingCart size={18} aria-hidden="true" />
              Add to Cart
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              aria-pressed={saved}
              onClick={handleWishlist}
            >
              <Heart
                size={18}
                fill={saved ? 'var(--danger)' : 'none'}
                color={saved ? 'var(--danger)' : 'currentColor'}
                aria-hidden="true"
              />
              {saved ? 'Saved' : 'Save to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      <section className="two-col-layout" aria-labelledby="reviews-heading">
        <div className="card card-pad">
          <h2 id="reviews-heading" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <MessageSquare size={18} aria-hidden="true" />
            Customer Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>
              No reviews yet. Be the first to review this product!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  style={{
                    paddingBottom: '0.9rem',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <strong>{rev.userName}</strong>
                    <span className="badge badge-warning">★ {rev.rating} / 5</span>
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-muted)' }}>{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.85rem' }}>Write a Review</h3>
          {isAuthenticated ? (
            <form onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label htmlFor="review-rating">Rating</label>
                <select
                  id="review-rating"
                  className="select"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                >
                  <option value="5">5 — Excellent</option>
                  <option value="4">4 — Very Good</option>
                  <option value="3">3 — Average</option>
                  <option value="2">2 — Fair</option>
                  <option value="1">1 — Poor</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="review-comment">Your review</label>
                <textarea
                  id="review-comment"
                  className="textarea"
                  required
                  minLength={5}
                  maxLength={600}
                  placeholder="Share how the product performs in daily use..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submittingReview}
              >
                {submittingReview ? 'Posting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                Log in
              </Link>{' '}
              to leave a verified customer review.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

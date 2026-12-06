import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist, notify } = useStore();
  const navigate = useNavigate();
  const saved = isInWishlist(product._id);

  async function handleCartClick() {
    if (!isAuthenticated) {
      notify('Please log in to add items to your cart.', 'error');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product._id, 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleWishlistClick() {
    if (!isAuthenticated) {
      notify('Please log in to save items to your wishlist.', 'error');
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(product._id);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="card product-card">
      <div className="product-img-wrap">
        <Link to={`/products/${product._id}`} aria-label={`View ${product.name}`}>
          <img
            src={product.imageUrl || '/products/headphones.jpg'}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = '/products/headphones.jpg';
            }}
          />
        </Link>
        <button
          type="button"
          className={`wishlist-float ${saved ? 'saved' : ''}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={handleWishlistClick}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="product-body">
        <div className="product-meta">
          <span>{product.category?.name || 'General'}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
            <Star size={13} fill="#eab308" color="#eab308" aria-hidden="true" />
            {product.rating ? product.rating.toFixed(1) : 'New'} ({product.numReviews || 0})
          </span>
        </div>

        <Link to={`/products/${product._id}`} className="product-title">
          {product.name}
        </Link>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {product.stock > 0 ? (
            <span className="badge badge-success">In Stock ({product.stock})</span>
          ) : (
            <span className="badge badge-danger">Out of Stock</span>
          )}
          {discountPct > 0 && (
            <span className="badge badge-warning">{discountPct}% OFF</span>
          )}
        </div>

        <div className="product-price-row">
          <span className="price-now">₹{product.price.toLocaleString('en-IN')}</span>
          {product.originalPrice > product.price && (
            <span className="price-old">
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ width: '100%', marginTop: '0.35rem' }}
          disabled={product.stock === 0}
          onClick={handleCartClick}
        >
          <ShoppingCart size={15} aria-hidden="true" />
          {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}

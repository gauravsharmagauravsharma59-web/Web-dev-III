import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function WishlistPage() {
  const { wishlist, addToCart, toggleWishlist, notify } = useStore();

  async function moveToCart(productId) {
    try {
      await addToCart(productId, 1);
      await toggleWishlist(productId);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="container">
      <h1 style={{ fontSize: '1.65rem', marginBottom: '1.25rem' }}>
        My Wishlist ({wishlist.length})
      </h1>

      {wishlist.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <Heart size={36} color="var(--text-muted)" style={{ marginInline: 'auto', marginBottom: '0.5rem' }} />
          <h2>No saved items yet</h2>
          <p style={{ color: 'var(--text-muted)', marginBlock: '0.5rem 1.25rem' }}>
            Tap the heart icon on any product to bookmark it for later.
          </p>
          <Link to="/" className="btn btn-primary">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map((product) => (
            <article key={product._id} className="card product-card">
              <div className="product-img-wrap">
                <Link to={`/products/${product._id}`}>
                  <img
                    src={product.imageUrl || '/products/headphones.jpg'}
                    alt={product.name}
                  />
                </Link>
              </div>
              <div className="product-body">
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {product.category?.name || 'General'}
                </span>
                <Link to={`/products/${product._id}`} className="product-title">
                  {product.name}
                </Link>
                <strong className="price-now">
                  ₹{product.price.toLocaleString('en-IN')}
                </strong>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    disabled={product.stock === 0}
                    onClick={() => moveToCart(product._id)}
                  >
                    <ShoppingCart size={14} aria-hidden="true" />
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Remove ${product.name} from wishlist`}
                    onClick={() => toggleWishlist(product._id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

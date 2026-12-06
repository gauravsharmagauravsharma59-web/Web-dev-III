import { useEffect, useState } from 'react';
import { Search, Sparkles, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const { categories, notify } = useStore();
  const [products, setProducts] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    apiRequest('/coupons/promos')
      .then((res) => setPromos(res.promos || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadError('');
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (selectedCategory !== 'all') params.set('category', selectedCategory);
        if (sort) params.set('sort', sort);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (inStockOnly) params.set('inStock', 'true');

        const res = await apiRequest(`/products?${params.toString()}`);
        if (active) setProducts(res.products || []);
      } catch (err) {
        if (active) {
          setLoadError(err.message);
          notify(err.message, 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, selectedCategory, sort, minPrice, maxPrice, inStockOnly, notify]);

  function resetFilters() {
    setSearch('');
    setSelectedCategory('all');
    setSort('newest');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
  }

  return (
    <div className="container">
      <section className="hero" aria-label="Featured Storefront">
        <div>
          <span className="hero-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            Curated Essentials · Fast Order Tracking
          </span>
          <h1>Shop smarter with CartCraft</h1>
          <p>
            Discover quality electronics, everyday carry, workspace gear, and fitness
            essentials. Save favorites to your wishlist, apply promo codes at checkout,
            and track every order in real time.
          </p>
        </div>

        {promos.length > 0 && (
          <div>
            <p style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.5rem', color: '#c7d2fe' }}>
              Active Promo Codes (use at checkout)
            </p>
            <div className="promo-strip">
              {promos.slice(0, 3).map((promo) => (
                <div key={promo._id} className="promo-pill">
                  <strong>{promo.code}</strong>
                  <span>
                    {promo.discountType === 'percent'
                      ? `${promo.discountValue}% off`
                      : `₹${promo.discountValue} off`}{' '}
                    (min ₹{promo.minOrderAmount})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <search>
        <form
          className="card filter-bar"
          onSubmit={(e) => e.preventDefault()}
          aria-label="Search and filter products"
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="product-search">Search products</label>
            <div style={{ position: 'relative' }}>
              <input
                id="product-search"
                type="search"
                className="input"
                placeholder="Search headphones, keyboard, backpack..."
                value={search}
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="min-price">Min price (₹)</label>
            <input
              id="min-price"
              type="number"
              min="0"
              className="input"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="max-price">Max price (₹)</label>
            <input
              id="max-price"
              type="number"
              min="0"
              className="input"
              placeholder="10000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="sort-select">Sort by</label>
            <select
              id="sort-select"
              className="select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', minBlockSize: '44px' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                style={{ inlineSize: '1.1rem', blockSize: '1.1rem', accentColor: 'var(--primary)' }}
              />
              In stock
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={resetFilters}
              title="Reset all filters"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          </div>
        </form>
      </search>

      <div className="category-pills" role="group" aria-label="Filter by category">
        <button
          type="button"
          className={`pill-btn ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          All Products
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            type="button"
            className={`pill-btn ${selectedCategory === cat._id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat._id)}
          >
            {cat.name} ({cat.productCount ?? 0})
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
        }}
      >
        <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <SlidersHorizontal size={18} aria-hidden="true" />
          Catalog
        </h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {loading ? 'Loading...' : `${products.length} product(s)`}
        </span>
      </div>

      {loading ? (
        <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading products...
        </div>
      ) : loadError ? (
        <div className="card card-pad" style={{ textAlign: 'center', borderColor: '#fecaca' }}>
          <h3 style={{ color: 'var(--danger)' }}>Could not load products</h3>
          <p style={{ color: 'var(--text-muted)', marginBlock: '0.5rem 0' }}>{loadError}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <Search size={32} color="var(--text-muted)" style={{ marginInline: 'auto', marginBottom: '0.5rem' }} />
          <h3>No matching products found</h3>
          <p style={{ color: 'var(--text-muted)', marginBlock: '0.5rem 1rem' }}>
            Try clearing some filters or searching for another keyword.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetFilters}>
            Show all products
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

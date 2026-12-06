import { useEffect, useId, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  BarChart3,
  Package,
  Layers,
  Tag,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useStore } from '../context/StoreContext';
import ConfirmDialog from '../components/ConfirmDialog';

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  originalPrice: '',
  category: '',
  brand: 'CartCraft Originals',
  stock: '10',
  imageUrl: '/products/headphones.jpg',
  featured: false,
};

export default function AdminDashboardPage() {
  const { categories, refreshCategories, notify } = useStore();

  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  // Product modal
  const productDialogRef = useRef(null);
  const productModalTitleId = useId();
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);

  // Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'percent',
    discountValue: '10',
    minOrderAmount: '500',
    expiresAt: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
  });

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function loadAllData() {
    setLoading(true);
    try {
      const [prodRes, ordRes, coupRes] = await Promise.all([
        apiRequest('/products?limit=50'),
        apiRequest(`/orders/admin/all${orderStatusFilter !== 'All' ? `?status=${orderStatusFilter}` : ''}`),
        apiRequest('/coupons'),
      ]);
      setProducts(prodRes.products || []);
      setOrders(ordRes.orders || []);
      setAnalytics(ordRes.analytics || null);
      setCoupons(coupRes.coupons || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, [orderStatusFilter]);

  function openNewProductModal() {
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      category: categories[0]?._id || '',
    });
    productDialogRef.current?.showModal();
  }

  function openEditProductModal(prod) {
    setEditingProductId(prod._id);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: String(prod.price),
      originalPrice: String(prod.originalPrice || ''),
      category: prod.category?._id || categories[0]?._id || '',
      brand: prod.brand || '',
      stock: String(prod.stock),
      imageUrl: prod.imageUrl || '/products/headphones.jpg',
      featured: Boolean(prod.featured),
    });
    productDialogRef.current?.showModal();
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : 0,
        stock: Number(productForm.stock),
      };
      if (editingProductId) {
        const res = await apiRequest(`/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setProducts((prev) =>
          prev.map((p) => (p._id === editingProductId ? res.product : p))
        );
        notify('Product updated successfully.', 'success');
      } else {
        const res = await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setProducts((prev) => [res.product, ...prev]);
        notify('Product created successfully.', 'success');
      }
      productDialogRef.current?.close();
      await refreshCategories();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleSaveCategory(e) {
    e.preventDefault();
    try {
      if (editingCatId) {
        await apiRequest(`/categories/${editingCatId}`, {
          method: 'PUT',
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
        notify('Category updated.', 'success');
      } else {
        await apiRequest('/categories', {
          method: 'POST',
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
        notify('Category created.', 'success');
      }
      setCatName('');
      setCatDesc('');
      setEditingCatId(null);
      await refreshCategories();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleOrderStatusChange(orderId, status) {
    try {
      const res = await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      notify(res.message, 'success');
      await loadAllData();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleCreateCoupon(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/coupons', {
        method: 'POST',
        body: JSON.stringify(couponForm),
      });
      setCoupons((prev) => [res.coupon, ...prev]);
      setCouponForm((prev) => ({ ...prev, code: '' }));
      notify(res.message, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleToggleCoupon(id) {
    try {
      const res = await apiRequest(`/coupons/${id}/toggle`, { method: 'PATCH' });
      setCoupons((prev) => prev.map((c) => (c._id === id ? res.coupon : c)));
      notify(res.message, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleConfirmedDelete() {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'product') {
        await apiRequest(`/products/${deleteTarget.id}`, { method: 'DELETE' });
        setProducts((prev) => prev.filter((p) => p._id !== deleteTarget.id));
        await refreshCategories();
        notify('Product deleted.', 'success');
      } else if (deleteTarget.type === 'category') {
        await apiRequest(`/categories/${deleteTarget.id}`, { method: 'DELETE' });
        await refreshCategories();
        notify('Category deleted.', 'success');
      } else if (deleteTarget.type === 'coupon') {
        await apiRequest(`/coupons/${deleteTarget.id}`, { method: 'DELETE' });
        setCoupons((prev) => prev.filter((c) => c._id !== deleteTarget.id));
        notify('Coupon deleted.', 'success');
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function exportOrdersCsv() {
    const header = ['Order Number', 'Customer', 'Email', 'Status', 'Payment', 'Total (INR)', 'Date'];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${(o.user?.name || o.shippingAddress?.fullName || '').replace(/"/g, '""')}"`,
      o.user?.email || '',
      o.status,
      o.paymentMethod,
      o.totalAmount,
      new Date(o.createdAt).toISOString().slice(0, 10),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cartcraft-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const maxCatRev = Math.max(
    1,
    ...(analytics?.revenueByCategory?.map((c) => c.revenue) || [1])
  );

  return (
    <div className="container">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem' }}>Admin Operations Dashboard</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Manage catalog inventory, categories, customer orders, promo codes, and revenue analytics.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNewProductModal}>
          <Plus size={17} aria-hidden="true" />
          Add Product
        </button>
      </div>

      {analytics && (
        <>
          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Total Revenue (Excl. Cancelled)</div>
              <div className="kpi-value">₹{analytics.totalRevenue.toLocaleString('en-IN')}</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Total Orders</div>
              <div className="kpi-value">{analytics.totalOrders}</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Catalog Products</div>
              <div className="kpi-value">{analytics.totalProducts}</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Registered Customers</div>
              <div className="kpi-value">{analytics.totalCustomers}</div>
            </div>
          </div>

          <div className="two-col-layout" style={{ marginBottom: '1.5rem' }}>
            <section className="card card-pad" aria-labelledby="cat-rev-heading">
              <h2 id="cat-rev-heading" style={{ fontSize: '1.05rem', marginBottom: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <BarChart3 size={17} aria-hidden="true" />
                Revenue by Category
              </h2>
              {analytics.revenueByCategory.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>No revenue recorded yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  {analytics.revenueByCategory.map((row) => (
                    <div key={row.category}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: '0.2rem' }}>
                        <span>{row.category}</span>
                        <strong>₹{row.revenue.toLocaleString('en-IN')}</strong>
                      </div>
                      <div style={{ height: '10px', borderRadius: '999px', background: 'var(--surface-subtle)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.round((row.revenue / maxCatRev) * 100)}%`,
                            height: '100%',
                            background: 'var(--primary)',
                            borderRadius: '999px',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card card-pad" aria-labelledby="status-breakdown-heading">
              <h2 id="status-breakdown-heading" style={{ fontSize: '1.05rem', marginBottom: '0.9rem' }}>
                Order Status Breakdown
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                {Object.entries(analytics.statusBreakdown).map(([status, count]) => (
                  <div
                    key={status}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: '0.86rem', fontWeight: 500 }}>{status}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      <div className="category-pills" role="tablist" aria-label="Admin management sections">
        {[
          { id: 'products', label: 'Products', icon: Package },
          { id: 'categories', label: 'Categories', icon: Layers },
          { id: 'orders', label: 'Orders', icon: BarChart3 },
          { id: 'coupons', label: 'Promo Coupons', icon: Tag },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`pill-btn ${activeTab === tab.id ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'products' && (
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Products table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading products...</td>
                </tr>
              ) : (
                products.map((prod) => (
                  <tr key={prod._id}>
                    <th>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <img
                          src={prod.imageUrl || '/products/headphones.jpg'}
                          alt=""
                          style={{ inlineSize: '42px', blockSize: '36px', objectFit: 'cover', borderRadius: '0.35rem' }}
                        />
                        <span>{prod.name}</span>
                      </div>
                    </th>
                    <td data-label="Category">{prod.category?.name || '—'}</td>
                    <td data-label="Price">₹{prod.price.toLocaleString('en-IN')}</td>
                    <td data-label="Stock">
                      <span className={`badge ${prod.stock > 5 ? 'badge-success' : prod.stock > 0 ? 'badge-warning' : 'badge-danger'}`}>
                        {prod.stock}
                      </span>
                    </td>
                    <td data-label="Rating">★ {prod.rating || 0}</td>
                    <td data-label="Actions">
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditProductModal(prod)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDeleteTarget({ type: 'product', id: prod._id, name: prod.name })
                          }
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="two-col-layout">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Categories table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Products</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <th>{cat.name}</th>
                    <td data-label="Products">{cat.productCount ?? 0}</td>
                    <td data-label="Actions">
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingCatId(cat._id);
                            setCatName(cat.name);
                            setCatDesc(cat.description || '');
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDeleteTarget({ type: 'category', id: cat._id, name: cat.name })
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form className="card card-pad" onSubmit={handleSaveCategory}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '0.9rem' }}>
              {editingCatId ? 'Edit Category' : 'Add Category'}
            </h2>
            <div className="form-group">
              <label htmlFor="cat-name">Category Name</label>
              <input
                id="cat-name"
                className="input"
                required
                minLength={2}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="cat-desc">Description</label>
              <textarea
                id="cat-desc"
                className="textarea"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary">
                {editingCatId ? 'Update Category' : 'Create Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'orders' && (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <label htmlFor="order-filter" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                Filter status:
              </label>
              <select
                id="order-filter"
                className="select"
                style={{ inlineSize: '180px' }}
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
              >
                <option value="All">All Orders</option>
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportOrdersCsv}>
              <Download size={15} aria-hidden="true" />
              Export Orders CSV
            </button>
          </div>

          <div className="table-wrapper" tabIndex={0} role="region" aria-label="All orders table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord._id}>
                    <th>
                      <div>{ord.orderNumber}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </th>
                    <td data-label="Customer">
                      <div>{ord.user?.name || ord.shippingAddress?.fullName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {ord.user?.email}
                      </div>
                    </td>
                    <td data-label="Items">{ord.items.reduce((s, i) => s + i.quantity, 0)} item(s)</td>
                    <td data-label="Total">
                      <strong>₹{ord.totalAmount.toLocaleString('en-IN')}</strong>
                    </td>
                    <td data-label="Status">
                      <select
                        aria-label={`Order status for ${ord.orderNumber}`}
                        className="select"
                        style={{ minBlockSize: '36px', padding: '0.3rem 0.6rem', inlineSize: '145px' }}
                        value={ord.status}
                        disabled={ord.status === 'Cancelled'}
                        onChange={(e) => handleOrderStatusChange(ord._id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'coupons' && (
        <div className="two-col-layout">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Promo coupons table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <th><code>{c.code}</code></th>
                    <td data-label="Discount">
                      {c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                    </td>
                    <td data-label="Min Order">₹{c.minOrderAmount}</td>
                    <td data-label="Status">
                      <span className={`badge ${c.isActive ? 'badge-success' : 'badge-neutral'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleCoupon(c._id)}
                        >
                          {c.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDeleteTarget({ type: 'coupon', id: c._id, name: c.code })
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form className="card card-pad" onSubmit={handleCreateCoupon}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '0.9rem' }}>Create Promo Code</h2>
            <div className="form-group">
              <label htmlFor="coupon-code">Code</label>
              <input
                id="coupon-code"
                className="input"
                required
                minLength={3}
                placeholder="FESTIVE20"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="coupon-type">Type</label>
                <select
                  id="coupon-type"
                  className="select"
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="coupon-val">Value</label>
                <input
                  id="coupon-val"
                  type="number"
                  min="1"
                  className="input"
                  required
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="coupon-min">Min Order (₹)</label>
                <input
                  id="coupon-min"
                  type="number"
                  min="0"
                  className="input"
                  value={couponForm.minOrderAmount}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="coupon-exp">Expires On</label>
                <input
                  id="coupon-exp"
                  type="date"
                  className="input"
                  required
                  value={couponForm.expiresAt}
                  onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Create Coupon
            </button>
          </form>
        </div>
      )}

      {/* Product Create/Edit Native Modal Dialog */}
      <dialog ref={productDialogRef} className="app-dialog" aria-labelledby={productModalTitleId}>
        <div className="dialog-head">
          <h2 id={productModalTitleId} style={{ fontSize: '1.15rem' }}>
            {editingProductId ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Close modal"
            onClick={() => productDialogRef.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveProduct}>
          <div className="dialog-body">
            <div className="form-group">
              <label htmlFor="prod-name">Product Name *</label>
              <input
                id="prod-name"
                className="input"
                required
                minLength={2}
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-desc">Description *</label>
              <textarea
                id="prod-desc"
                className="textarea"
                required
                minLength={10}
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="prod-price">Price (₹) *</label>
                <input
                  id="prod-price"
                  type="number"
                  min="1"
                  className="input"
                  required
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="prod-orig">Original MRP (₹)</label>
                <input
                  id="prod-orig"
                  type="number"
                  min="0"
                  className="input"
                  value={productForm.originalPrice}
                  onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="prod-cat">Category *</label>
                <select
                  id="prod-cat"
                  className="select"
                  required
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="prod-stock">Stock *</label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  className="input"
                  required
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="prod-brand">Brand</label>
                <input
                  id="prod-brand"
                  className="input"
                  value={productForm.brand}
                  onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="prod-img">Image URL</label>
                <input
                  id="prod-img"
                  className="input"
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="dialog-foot">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => productDialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingProductId ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type}?`}
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleConfirmedDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

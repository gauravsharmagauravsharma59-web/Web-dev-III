import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  ShoppingCart,
  Package,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount, wishlist, notify } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
    notify('You have been logged out.');
    navigate('/');
  }

  const navLinkClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link';

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-inner">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark" aria-hidden="true">
              <ShoppingBag size={18} />
            </span>
            <span>CartCraft</span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary">
            <ul className="nav-links">
              <li>
                <NavLink to="/" end className={navLinkClass}>
                  Shop
                </NavLink>
              </li>
              {isAuthenticated && (
                <>
                  <li>
                    <NavLink to="/wishlist" className={navLinkClass}>
                      <Heart size={16} aria-hidden="true" />
                      Wishlist
                      {wishlist.length > 0 && (
                        <span className="badge-count">{wishlist.length}</span>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/cart" className={navLinkClass}>
                      <ShoppingCart size={16} aria-hidden="true" />
                      Cart
                      {cartCount > 0 && (
                        <span className="badge-count">{cartCount}</span>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/orders" className={navLinkClass}>
                      <Package size={16} aria-hidden="true" />
                      Orders
                    </NavLink>
                  </li>
                </>
              )}
              {isAdmin && (
                <li>
                  <NavLink to="/admin" className={navLinkClass}>
                    <ShieldCheck size={16} aria-hidden="true" />
                    Admin
                  </NavLink>
                </li>
              )}
            </ul>
          </nav>

          <div className="nav-actions">
            {isAuthenticated ? (
              <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className="badge badge-primary">
                  {user.name.split(' ')[0]} ({user.role})
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="desktop-nav" style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Sign up
                </Link>
              </div>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        <nav
          id="mobile-nav-drawer"
          className={`mobile-drawer ${menuOpen ? 'open' : ''}`}
          aria-label="Mobile Navigation"
        >
          <ul className="nav-links">
            <li>
              <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Shop
              </NavLink>
            </li>
            {isAuthenticated ? (
              <>
                <li>
                  <NavLink to="/wishlist" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    Wishlist ({wishlist.length})
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/cart" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    Cart ({cartCount})
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/orders" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    My Orders
                  </NavLink>
                </li>
                {isAdmin && (
                  <li>
                    <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                      Admin Dashboard
                    </NavLink>
                  </li>
                )}
                <li style={{ paddingTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Logout ({user.name})
                  </button>
                </li>
              </>
            ) : (
              <li style={{ display: 'flex', gap: '0.5rem', paddingTop: '0.5rem' }}>
                <Link
                  to="/login"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => setMenuOpen(false)}
                >
                  Sign up
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [categories, setCategories] = useState([]);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await apiRequest('/categories');
      setCategories(res.categories || []);
    } catch {
      // Handled gracefully in pages
    }
  }, []);

  const refreshStore = useCallback(async () => {
    if (!isAuthenticated) {
      setCart([]);
      setWishlist([]);
      return;
    }
    try {
      const res = await apiRequest('/store');
      setCart(res.cart || []);
      setWishlist(res.wishlist || []);
    } catch {
      setCart([]);
      setWishlist([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  async function addToCart(productId, quantity = 1) {
    const res = await apiRequest('/store/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    setCart(res.cart || []);
    setWishlist(res.wishlist || []);
    notify(res.message || 'Added to cart', 'success');
  }

  async function updateCartQuantity(productId, quantity) {
    const res = await apiRequest(`/store/cart/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
    setCart(res.cart || []);
  }

  async function removeFromCart(productId) {
    const res = await apiRequest(`/store/cart/${productId}`, {
      method: 'DELETE',
    });
    setCart(res.cart || []);
    notify('Item removed from cart');
  }

  async function clearCart() {
    const res = await apiRequest('/store/cart', { method: 'DELETE' });
    setCart(res.cart || []);
  }

  async function toggleWishlist(productId) {
    const res = await apiRequest(`/store/wishlist/${productId}`, {
      method: 'POST',
    });
    setWishlist(res.wishlist || []);
    notify(res.message, 'success');
    return res.inWishlist;
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + (item.product?.price || 0) * item.quantity,
    0
  );

  const isInWishlist = useCallback(
    (productId) => wishlist.some((item) => item._id === productId),
    [wishlist]
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        categories,
        cartCount,
        cartSubtotal,
        toasts,
        notify,
        dismissToast,
        refreshCategories,
        refreshStore,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}

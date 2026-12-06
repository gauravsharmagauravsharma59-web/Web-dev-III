const express = require('express');
const {
  getCartAndWishlist,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  toggleWishlist,
} = require('../controllers/cartController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getCartAndWishlist);
router.post('/cart', addToCart);
router.put('/cart/:productId', updateCartItem);
router.delete('/cart/:productId', removeFromCart);
router.delete('/cart', clearCart);
router.post('/wishlist/:productId', toggleWishlist);

module.exports = router;

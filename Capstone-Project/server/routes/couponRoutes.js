const express = require('express');
const {
  getActivePromos,
  validateCoupon,
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
} = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/promos', getActivePromos);
router.post('/validate', protect, validateCoupon);

router.get('/', protect, authorize('admin'), getCoupons);
router.post('/', protect, authorize('admin'), createCoupon);
router.patch('/:id/toggle', protect, authorize('admin'), toggleCoupon);
router.delete('/:id', protect, authorize('admin'), deleteCoupon);

module.exports = router;

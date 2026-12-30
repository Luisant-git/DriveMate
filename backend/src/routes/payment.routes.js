import express from 'express';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getRazorpayOrderStatus,
  markRazorpayOrderStatus,
  getAdminPaymentLogs,
} from '../controllers/payment.controller.js';
import {
  authenticateToken,
  authenticateTokenAllowPendingDriver,
  requireRole,
} from '../middleware/auth.js';

const router = express.Router();

router.post('/razorpay/order', authenticateTokenAllowPendingDriver, createRazorpayOrder);
router.post('/razorpay/verify', authenticateTokenAllowPendingDriver, verifyRazorpayPayment);
router.get('/razorpay/order/:orderId/status', authenticateTokenAllowPendingDriver, getRazorpayOrderStatus);
router.post('/razorpay/status', authenticateTokenAllowPendingDriver, markRazorpayOrderStatus);
router.get('/admin/logs', authenticateToken, requireRole(['ADMIN']), getAdminPaymentLogs);

export default router;

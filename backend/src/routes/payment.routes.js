import express from 'express';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getRazorpayOrderStatus,
  markRazorpayOrderStatus,
  getAdminPaymentLogs,
} from '../controllers/payment.controller.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.post('/razorpay/order', authenticateToken, createRazorpayOrder);
router.post('/razorpay/verify', authenticateToken, verifyRazorpayPayment);
router.get('/razorpay/order/:orderId/status', authenticateToken, getRazorpayOrderStatus);
router.post('/razorpay/status', authenticateToken, markRazorpayOrderStatus);
router.get('/admin/logs', authenticateToken, requireRole(['ADMIN']), getAdminPaymentLogs);

export default router;

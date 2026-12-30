import express from 'express';
import {
  getPlatformChargeConfig,
  updatePlatformChargeConfig,
  createPendingDriverPlatformCharge,
  recordDriverPlatformChargePayment,
  getMyPlatformCharge,
  getAllDriverPlatformCharges,
  getAdminDriverPlatformCharge,
  recordAdminDriverPlatformCharge,
} from '../controllers/platformCharge.controller.js';
import {
  authenticateToken,
  authenticateTokenAllowPendingDriver,
  requireRole,
} from '../middleware/auth.js';

const router = express.Router();

router.get('/config', getPlatformChargeConfig);
router.put('/config', authenticateToken, requireRole(['ADMIN']), updatePlatformChargeConfig);
router.post('/pending', authenticateTokenAllowPendingDriver, createPendingDriverPlatformCharge);
router.post('/pay', authenticateTokenAllowPendingDriver, recordDriverPlatformChargePayment);
router.get('/my', authenticateToken, requireRole(['DRIVER']), getMyPlatformCharge);
router.get('/admin/list', authenticateToken, requireRole(['ADMIN']), getAllDriverPlatformCharges);
router.get('/admin/driver/:driverId', authenticateToken, requireRole(['ADMIN']), getAdminDriverPlatformCharge);
router.post('/admin/record', authenticateToken, requireRole(['ADMIN']), recordAdminDriverPlatformCharge);

export default router;

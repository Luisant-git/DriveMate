import express from 'express';
import {
  createSubscriptionPlan,
  getSubscriptionPlans,
  getSubscriptionCategories,
  createSubscriptionCategory,
  reorderSubscriptionCategories,
  renameSubscriptionCategory,
  deleteSubscriptionCategory,
  purchaseSubscription,
  getDriverSubscription,
  updateSubscriptionPlan,
  deleteSubscriptionPlan,
  getActivePackagesForDrivers,
  getAllSubscriptions,
  rejectSubscription,
  setSubscriptionStatus,
  adminCreateSubscription,
  updateSubscriptionPayment,
  getDriverAllActiveSubscriptions,
  getDriverSubscriptionBills,
  payRemainingAmount,
  settleDriverCommission,
} from '../controllers/subscription.controller.js';
import { getLeadSubscriptions } from '../controllers/leadSubscription.controller.js';
import { authenticateToken, authenticateLead, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /api/subscriptions/plans:
 *   post:
 *     summary: Create subscription plan (Admin)
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - duration
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Monthly Plan"
 *               duration:
 *                 type: integer
 *                 example: 30
 *                 description: Duration in days
 *               price:
 *                 type: number
 *                 example: 999
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Plan created successfully
 */
router.get('/categories', getSubscriptionCategories);
router.post('/categories', authenticateToken, requireRole(['ADMIN']), createSubscriptionCategory);
router.put('/categories/order', authenticateToken, requireRole(['ADMIN']), reorderSubscriptionCategories);
router.put('/categories', authenticateToken, requireRole(['ADMIN']), renameSubscriptionCategory);
router.delete('/categories', authenticateToken, requireRole(['ADMIN']), deleteSubscriptionCategory);

router.post('/plans', authenticateToken, requireRole(['ADMIN']), createSubscriptionPlan);

/**
 * @swagger
 * /api/subscriptions/plans:
 *   get:
 *     summary: Get all subscription plans
 *     tags: [Subscription]
 *     responses:
 *       200:
 *         description: List of subscription plans
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   name:
 *                     type: string
 *                   duration:
 *                     type: integer
 *                   price:
 *                     type: number
 */
router.get('/plans', getSubscriptionPlans);

/**
 * @swagger
 * /api/subscriptions/purchase:
 *   post:
 *     summary: Purchase subscription (Driver)
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - planId
 *             properties:
 *               planId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Subscription purchased
 */


router.post('/purchase', authenticateToken, requireRole(['DRIVER']), purchaseSubscription);
/**
 * @swagger
 * /api/subscriptions/plans/{id}:
 *   put:
 *     summary: Update subscription plan (Admin)
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               duration:
 *                 type: integer
 *               price:
 *                 type: number
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Plan updated successfully
 */
router.put(
  '/plans/:id',
  authenticateToken,
  requireRole(['ADMIN']),
  updateSubscriptionPlan
);

/**
 * @swagger
 * /api/subscriptions/plans/{id}:
 *   delete:
 *     summary: Delete subscription plan (Admin)
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Plan deleted successfully
 */
router.delete(
  '/plans/:id',
  authenticateToken,
  requireRole(['ADMIN']),
  deleteSubscriptionPlan
);

/**
 * @swagger
 * /api/subscriptions/driver:
 *   get:
 *     summary: Get driver's subscription
 *     tags: [Subscription]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Driver subscription details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [ACTIVE, EXPIRED, CANCELLED]
 *                 startDate:
 *                   type: string
 *                   format: date-time
 *                 endDate:
 *                   type: string
 *                   format: date-time
 */
router.get('/all', authenticateToken, requireRole(['ADMIN']), getAllSubscriptions);

router.get('/active-packages', getActivePackagesForDrivers);

router.put('/reject/:id', authenticateToken, requireRole(['ADMIN']), rejectSubscription);

// Admin activate / deactivate a subscription
router.put('/admin/status/:id', authenticateToken, requireRole(['ADMIN']), setSubscriptionStatus);

router.get('/driver', authenticateToken, requireRole(['DRIVER']), getDriverSubscription);
router.get('/driver/active-list', authenticateToken, requireRole(['DRIVER']), getDriverAllActiveSubscriptions);
router.get('/driver/bills', authenticateToken, requireRole(['DRIVER']), getDriverSubscriptionBills);
router.get('/lead', authenticateLead, getLeadSubscriptions);

router.post('/admin/create', authenticateToken, requireRole(['ADMIN']), adminCreateSubscription);

router.put('/admin/update-payment/:id', authenticateToken, requireRole(['ADMIN']), updateSubscriptionPayment);

// Driver pays their own remaining amount
router.post('/pay-remaining/:id', authenticateToken, requireRole(['DRIVER']), payRemainingAmount);

router.post('/admin/settle-commission/:id', authenticateToken, requireRole(['ADMIN']), settleDriverCommission);

export default router;
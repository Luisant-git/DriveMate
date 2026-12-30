import express from 'express';
import { getTopBanner, updateTopBanner } from '../controllers/topBanner.controller.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getTopBanner);
router.put('/', authenticateToken, requireRole(['ADMIN']), updateTopBanner);

export default router;

import prisma from '../config/database.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';

const PAYMENT_STALE_AFTER_MS = 2 * 60 * 1000;

let tableEnsured = false;
const ensureRazorpayLogsTable = async () => {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS razorpay_payment_logs (
      id TEXT PRIMARY KEY,
      "orderId" TEXT UNIQUE NOT NULL,
      "paymentId" TEXT,
      "userId" TEXT,
      "userRole" TEXT,
      "userName" TEXT,
      "userPhone" TEXT,
      "purpose" TEXT,
      "referenceId" TEXT,
      "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "currency" TEXT NOT NULL DEFAULT 'INR',
      "status" TEXT NOT NULL DEFAULT 'CREATED',
      "errorDescription" TEXT,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // If table was created earlier with TIMESTAMP (without timezone), convert it to TIMESTAMPTZ using DB's local timezone
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'razorpay_payment_logs'
          AND column_name = 'createdAt'
          AND data_type = 'timestamp without time zone'
      ) THEN
        ALTER TABLE razorpay_payment_logs
          ALTER COLUMN "createdAt" TYPE TIMESTAMPTZ USING "createdAt" AT TIME ZONE current_setting('TIMEZONE'),
          ALTER COLUMN "updatedAt" TYPE TIMESTAMPTZ USING "updatedAt" AT TIME ZONE current_setting('TIMEZONE');
      END IF;
    END $$;
  `).catch(() => {});
  tableEnsured = true;
};

const resolveActorInfo = async (req) => {
  const userId = req.user?.userId || req.user?.id || null;
  const role = req.user?.role || null;
  let userName = req.user?.name || null;
  let userPhone = req.user?.phone || null;

  if (userId && (!userName || !userPhone)) {
    try {
      if (role === 'DRIVER') {
        const d = await prisma.driver.findUnique({ where: { id: userId }, select: { name: true, phone: true } });
        userName = userName || d?.name || null;
        userPhone = userPhone || d?.phone || null;
      } else if (role === 'CUSTOMER') {
        const c = await prisma.customer.findUnique({ where: { id: userId }, select: { name: true, phone: true } });
        userName = userName || c?.name || null;
        userPhone = userPhone || c?.phone || null;
      }
    } catch {
      // Ignore lookup failure
    }
  }
  return { userId, userRole: role, userName, userPhone };
};

const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured');
  }
  return { instance: new Razorpay({ key_id, key_secret }), key_id, key_secret };
};

export const createRazorpayOrder = async (req, res) => {
  try {
    const { amount, purpose = 'PAYMENT', referenceId = '', notes = {} } = req.body;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Valid positive amount is required' });
    }

    const { instance, key_id } = getRazorpayInstance();
    const amountPaise = Math.round(numericAmount * 100);
    const receipt = `snp_${String(purpose).toLowerCase().slice(0, 12)}_${Date.now().toString().slice(-8)}`;

    const order = await instance.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      payment_capture: 1,
      notes: {
        purpose: String(purpose),
        referenceId: String(referenceId || ''),
        userId: String(req.user?.userId || req.user?.id || ''),
        ...notes,
      },
    });

    try {
      await ensureRazorpayLogsTable();
      const actor = await resolveActorInfo(req);
      const logId = `rlog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO razorpay_payment_logs (id, "orderId", "userId", "userRole", "userName", "userPhone", "purpose", "referenceId", "amount", "currency", "status")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'CREATED')
         ON CONFLICT ("orderId") DO NOTHING`,
        logId,
        order.id,
        actor.userId,
        actor.userRole,
        actor.userName,
        actor.userPhone,
        String(purpose),
        String(referenceId || ''),
        numericAmount,
        order.currency || 'INR'
      );
    } catch (logErr) {
      console.warn('[Razorpay] Log create skipped:', logErr.message);
    }

    res.json({
      success: true,
      orderId: order.id,
      amount: numericAmount,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: key_id,
    });
  } catch (error) {
    console.error('[Razorpay] Create order error:', error);
    const msg = error?.error?.description || error?.message || 'Failed to create Razorpay order';
    res.status(error?.statusCode || 500).json({ success: false, error: msg });
  }
};

export const verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      amount,
      bookingId,
      tripId,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, error: 'Missing Razorpay payment verification fields' });
    }

    const { key_secret } = getRazorpayInstance();
    const expectedSignature = crypto
      .createHmac('sha256', key_secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const isValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      await ensureRazorpayLogsTable().catch(() => {});
      await prisma.$executeRawUnsafe(
        `UPDATE razorpay_payment_logs SET "status" = 'FAILED', "errorDescription" = 'Invalid signature', "updatedAt" = NOW() WHERE "orderId" = $1`,
        razorpay_order_id
      ).catch(() => {});
      return res.status(400).json({ success: false, error: 'Invalid Razorpay payment signature' });
    }

    await ensureRazorpayLogsTable().catch(() => {});
    await prisma.$executeRawUnsafe(
      `UPDATE razorpay_payment_logs SET "status" = 'CAPTURED', "paymentId" = $1, "updatedAt" = NOW() WHERE "orderId" = $2`,
      razorpay_payment_id,
      razorpay_order_id
    ).catch(() => {});

    const numericAmount = Number(amount || 0);
    if (numericAmount > 0) {
      await prisma.payment.create({
        data: {
          bookingId: bookingId || null,
          tripId: tripId || null,
          amount: numericAmount,
          paymentType: 'FULL_PAYMENT',
          status: 'COMPLETED',
          gatewayRef: razorpay_payment_id,
        },
      }).catch((err) => console.warn('[Razorpay] Payment log skipped:', err.message));
    }

    res.json({
      success: true,
      verified: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
    });
  } catch (error) {
    console.error('[Razorpay] Verify payment error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to verify Razorpay payment' });
  }
};

export const getRazorpayOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId) {
      return res.status(400).json({ success: false, error: 'orderId is required' });
    }

    const { instance } = getRazorpayInstance();
    const [order, paymentsRes] = await Promise.all([
      instance.orders.fetch(orderId),
      instance.orders.fetchPayments(orderId),
    ]);

    const items = paymentsRes?.items || [];
    const capturedPayment = items.find((p) => p.status === 'captured') || null;
    const failedPayment = items.find((p) => p.status === 'failed') || null;
    const paid = order?.status === 'paid' || Boolean(capturedPayment);

    await ensureRazorpayLogsTable().catch(() => {});
    if (paid && capturedPayment?.id) {
      await prisma.$executeRawUnsafe(
        `UPDATE razorpay_payment_logs SET "status" = 'CAPTURED', "paymentId" = $1, "updatedAt" = NOW() WHERE "orderId" = $2`,
        capturedPayment.id,
        orderId
      ).catch(() => {});
    } else if (failedPayment) {
      await prisma.$executeRawUnsafe(
        `UPDATE razorpay_payment_logs SET "status" = 'FAILED', "paymentId" = $1, "errorDescription" = $2, "updatedAt" = NOW() WHERE "orderId" = $3 AND "status" = 'CREATED'`,
        failedPayment.id,
        failedPayment.error_description || 'Payment failed',
        orderId
      ).catch(() => {});
    }

    res.json({
      success: true,
      orderId,
      orderStatus: order?.status || 'created',
      paid,
      paymentId: capturedPayment?.id || null,
    });
  } catch (error) {
    console.error('[Razorpay] Order status check error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to check order status' });
  }
};

export const markRazorpayOrderStatus = async (req, res) => {
  try {
    const { orderId, status = 'FAILED', errorDescription = '', paymentId = null } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, error: 'orderId is required' });
    }
    const allowed = ['FAILED', 'TIMED_OUT'];
    const nextStatus = allowed.includes(status) ? status : 'FAILED';
    await ensureRazorpayLogsTable();
    await prisma.$executeRawUnsafe(
      `UPDATE razorpay_payment_logs
       SET "status" = $1, "errorDescription" = COALESCE(NULLIF($2, ''), "errorDescription"), "paymentId" = COALESCE($3, "paymentId"), "updatedAt" = NOW()
       WHERE "orderId" = $4 AND "status" = 'CREATED'`,
      nextStatus,
      String(errorDescription || ''),
      paymentId,
      orderId
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getAdminPaymentLogs = async (req, res) => {
  try {
    await ensureRazorpayLogsTable();

    // Mark stale CREATED orders (> 2 minutes old) as TIMED_OUT
    const staleCutoff = new Date(Date.now() - PAYMENT_STALE_AFTER_MS);
    await prisma.$executeRawUnsafe(
      `UPDATE razorpay_payment_logs
       SET "status" = 'TIMED_OUT', "errorDescription" = COALESCE("errorDescription", 'Checkout session timed out'), "updatedAt" = NOW()
       WHERE "status" = 'CREATED' AND "createdAt" < $1`,
      staleCutoff
    );

    const status = String(req.query.status || 'ALL').toUpperCase();
    const fromDate = req.query.fromDate ? String(req.query.fromDate) : '';
    const toDate = req.query.toDate ? String(req.query.toDate) : '';
    const search = req.query.search ? String(req.query.search).trim() : '';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '15'), 10) || 15));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (fromDate) {
      params.push(new Date(`${fromDate}T00:00:00.000+05:30`));
      conditions.push(`"createdAt" >= $${params.length}`);
    }
    if (toDate) {
      params.push(new Date(`${toDate}T23:59:59.999+05:30`));
      conditions.push(`"createdAt" <= $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `("orderId" ILIKE $${idx} OR COALESCE("paymentId", '') ILIKE $${idx} OR COALESCE("userName", '') ILIKE $${idx} OR COALESCE("userPhone", '') ILIKE $${idx} OR COALESCE("purpose", '') ILIKE $${idx})`
      );
    }

    const baseWhere = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const statusParams = [...params];
    let fullWhere = baseWhere;
    if (status && status !== 'ALL') {
      statusParams.push(status);
      fullWhere = baseWhere
        ? `${baseWhere} AND "status" = $${statusParams.length}`
        : `WHERE "status" = $${statusParams.length}`;
    }

    const [rows, countRows, statusCountsRows] = await Promise.all([
      prisma.$queryRawUnsafe(
        `SELECT * FROM razorpay_payment_logs ${fullWhere} ORDER BY "createdAt" DESC LIMIT ${limit} OFFSET ${offset}`,
        ...statusParams
      ),
      prisma.$queryRawUnsafe(
        `SELECT COUNT(*)::int AS total FROM razorpay_payment_logs ${fullWhere}`,
        ...statusParams
      ),
      prisma.$queryRawUnsafe(
        `SELECT "status", COUNT(*)::int AS cnt FROM razorpay_payment_logs ${baseWhere} GROUP BY "status"`,
        ...params
      ),
    ]);

    const total = countRows?.[0]?.total || 0;
    const counts = { ALL: 0, CAPTURED: 0, FAILED: 0, TIMED_OUT: 0, CREATED: 0 };
    for (const r of statusCountsRows || []) {
      const k = r.status;
      const c = Number(r.cnt || 0);
      if (k in counts) counts[k] = c;
      counts.ALL += c;
    }

    res.json({
      success: true,
      logs: rows || [],
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts,
    });
  } catch (error) {
    console.error('[Razorpay] Admin logs error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to load payment logs' });
  }
};

export const createPayment = async (req, res) => {
  try {
    const {
      bookingId,
      tripId,
      amount,
      paymentType,
      gatewayRef,
    } = req.body;

    const payment = await prisma.payment.create({
      data: {
        bookingId,
        tripId,
        amount,
        paymentType,
        gatewayRef,
        status: 'COMPLETED', // Assume payment is successful for now
      },
    });

    // Update booking/trip payment status
    if (bookingId) {
      await prisma.booking.update({
        where: { id: bookingId },
        data: { 
          advancePayment: paymentType === 'ADVANCE' ? amount : undefined,
          finalAmount: paymentType === 'FULL_PAYMENT' ? amount : undefined,
        },
      });
    }

    if (tripId) {
      await prisma.trip.update({
        where: { id: tripId },
        data: { 
          paidAmount: { increment: amount },
        },
      });
    }

    res.status(201).json(payment);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getPayments = async (req, res) => {
  try {
    const { bookingId, tripId } = req.query;
    
    const payments = await prisma.payment.findMany({
      where: {
        ...(bookingId && { bookingId }),
        ...(tripId && { tripId }),
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { status } = req.body;

    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: { status },
    });

    res.json(payment);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getAllPayments = async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const totalAmount = await prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    });

    res.json({
      payments,
      totalRevenue: totalAmount._sum.amount || 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
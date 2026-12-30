import prisma from '../config/database.js';

let tablesEnsured = false;

const ensurePlatformChargesTables = async () => {
  if (tablesEnsured) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS platform_charge_settings (
      id TEXT PRIMARY KEY,
      amount DOUBLE PRECISION NOT NULL DEFAULT 0,
      description TEXT,
      "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await prisma.$executeRawUnsafe(`
    INSERT INTO platform_charge_settings (id, amount, description, "isActive")
    VALUES ('default', 0, 'Driver registration platform charge', TRUE)
    ON CONFLICT (id) DO NOTHING
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS driver_platform_charges (
      id TEXT PRIMARY KEY,
      "driverId" TEXT UNIQUE NOT NULL,
      "driverName" TEXT,
      "driverPhone" TEXT,
      "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "remainingAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
      "paymentMode" TEXT,
      "razorpayOrderId" TEXT,
      "razorpayPaymentId" TEXT,
      "receiptNo" TEXT,
      "paymentHistory" JSONB NOT NULL DEFAULT '[]'::jsonb,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  tablesEnsured = true;
};

const fetchConfigRow = async () => {
  await ensurePlatformChargesTables();
  const rows = await prisma.$queryRawUnsafe(
    `SELECT id, amount, description, "isActive", "updatedAt" FROM platform_charge_settings WHERE id = 'default' LIMIT 1`
  );
  return rows[0] || { id: 'default', amount: 0, description: '', isActive: true };
};

export const getPlatformChargeConfig = async (req, res) => {
  try {
    const config = await fetchConfigRow();
    res.json({ success: true, config });
  } catch (error) {
    console.error('[PlatformCharge] Get config error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updatePlatformChargeConfig = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const { amount, description = '', isActive = true } = req.body;
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      return res.status(400).json({ success: false, error: 'Valid non-negative amount is required' });
    }

    await prisma.$executeRawUnsafe(
      `INSERT INTO platform_charge_settings (id, amount, description, "isActive", "updatedAt")
       VALUES ('default', $1, $2, $3, NOW())
       ON CONFLICT (id) DO UPDATE SET
         amount = EXCLUDED.amount,
         description = EXCLUDED.description,
         "isActive" = EXCLUDED."isActive",
         "updatedAt" = NOW()`,
      numericAmount,
      String(description || ''),
      Boolean(isActive)
    );

    const config = await fetchConfigRow();
    res.json({ success: true, config });
  } catch (error) {
    console.error('[PlatformCharge] Update config error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const createPendingDriverPlatformCharge = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const driverId = req.user?.userId || req.user?.id;
    if (!driverId) {
      return res.status(401).json({ success: false, error: 'Driver authentication required' });
    }

    const existingRows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driverId
    );
    if (existingRows.length > 0) {
      return res.json({ success: true, charge: existingRows[0] });
    }

    const config = await fetchConfigRow();
    const totalAmount = config.isActive ? Number(config.amount || 0) : 0;
    if (totalAmount <= 0) {
      return res.json({ success: true, charge: null });
    }

    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      select: { id: true, name: true, phone: true },
    });
    if (!driver) {
      return res.status(404).json({ success: false, error: 'Driver not found' });
    }

    const id = `dpc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO driver_platform_charges (
         id, "driverId", "driverName", "driverPhone", "totalAmount", "paidAmount",
         "remainingAmount", "paymentStatus", "paymentHistory"
       )
       VALUES ($1, $2, $3, $4, $5, 0, $5, 'PENDING', '[]'::jsonb)`,
      id,
      driver.id,
      driver.name,
      driver.phone,
      totalAmount
    );

    const createdRows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driver.id
    );
    res.json({ success: true, charge: createdRows[0] });
  } catch (error) {
    console.error('[PlatformCharge] Create pending error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const recordDriverPlatformChargePayment = async (req, res) => {
  try {
    await ensurePlatformChargesTables();

    const userId = req.user?.userId || req.user?.id;
    const role = req.user?.role;
    const targetDriverId = role === 'ADMIN' && req.body.driverId ? req.body.driverId : userId;

    if (!targetDriverId) {
      return res.status(401).json({ success: false, error: 'Driver authentication required' });
    }

    const { paidAmount, orderId, paymentId, paymentMode } = req.body;
    const numericPaid = Number(paidAmount);

    if (!Number.isFinite(numericPaid) || numericPaid <= 0) {
      return res.status(400).json({ success: false, error: 'Valid positive paid amount is required' });
    }

    if (!orderId || !paymentId) {
      return res.status(400).json({ success: false, error: 'Razorpay orderId and paymentId are required' });
    }

    // Verify payment was captured in razorpay_payment_logs
    const verifiedRows = await prisma.$queryRawUnsafe(
      `SELECT "orderId", "paymentId", amount, status FROM razorpay_payment_logs
       WHERE "orderId" = $1 AND "paymentId" = $2 AND status = 'CAPTURED'
       LIMIT 1`,
      String(orderId),
      String(paymentId)
    ).catch(() => []);

    if (!verifiedRows || verifiedRows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Razorpay payment could not be verified as captured',
      });
    }

    const driver = await prisma.driver.findUnique({
      where: { id: targetDriverId },
      select: { id: true, name: true, phone: true },
    });

    if (!driver) {
      return res.status(404).json({ success: false, error: 'Driver not found' });
    }

    const config = await fetchConfigRow();
    const existingRows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driver.id
    );
    const existing = existingRows[0] || null;

    // Prevent duplicate recording for the same paymentId
    if (existing && Array.isArray(existing.paymentHistory)) {
      const alreadyRecorded = existing.paymentHistory.some((h) => h.paymentId === String(paymentId));
      if (alreadyRecorded) {
        return res.json({ success: true, charge: existing });
      }
    }

    const totalAmount = existing ? Number(existing.totalAmount) : Number(config.amount || numericPaid);
    const prevPaid = existing ? Number(existing.paidAmount || 0) : 0;
    const newPaid = Math.min(totalAmount, Number((prevPaid + numericPaid).toFixed(2)));
    const remainingAmount = Math.max(0, Number((totalAmount - newPaid).toFixed(2)));
    const paymentStatus = remainingAmount <= 0 ? 'PAID' : 'PARTIAL';
    const resolvedMode = paymentMode || (remainingAmount <= 0 && prevPaid === 0 ? 'FULL' : 'PARTIAL');
    const countRows = await prisma.$queryRawUnsafe(
      `SELECT COALESCE(SUM(jsonb_array_length("paymentHistory")), 0)::int AS total FROM driver_platform_charges`
    );
    const nextSeq = Number(countRows?.[0]?.total || 0) + 1;
    const receiptNo = `PC-${String(nextSeq).padStart(5, '0')}`;

    const historyEntry = {
      receiptNo,
      orderId: String(orderId),
      paymentId: String(paymentId),
      amount: numericPaid,
      mode: resolvedMode,
      paidAt: new Date().toISOString(),
    };

    const existingHistory = existing && Array.isArray(existing.paymentHistory) ? existing.paymentHistory : [];
    const updatedHistory = [...existingHistory, historyEntry];

    if (existing) {
      await prisma.$executeRawUnsafe(
        `UPDATE driver_platform_charges
         SET "driverName" = $1,
             "driverPhone" = $2,
             "paidAmount" = $3,
             "remainingAmount" = $4,
             "paymentStatus" = $5,
             "paymentMode" = $6,
             "razorpayOrderId" = $7,
             "razorpayPaymentId" = $8,
             "receiptNo" = $9,
             "paymentHistory" = $10::jsonb,
             "updatedAt" = NOW()
         WHERE "driverId" = $11`,
        driver.name,
        driver.phone,
        newPaid,
        remainingAmount,
        paymentStatus,
        resolvedMode,
        String(orderId),
        String(paymentId),
        receiptNo,
        JSON.stringify(updatedHistory),
        driver.id
      );
    } else {
      const id = `dpc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO driver_platform_charges (
           id, "driverId", "driverName", "driverPhone", "totalAmount", "paidAmount",
           "remainingAmount", "paymentStatus", "paymentMode", "razorpayOrderId",
           "razorpayPaymentId", "receiptNo", "paymentHistory"
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)`,
        id,
        driver.id,
        driver.name,
        driver.phone,
        totalAmount,
        newPaid,
        remainingAmount,
        paymentStatus,
        resolvedMode,
        String(orderId),
        String(paymentId),
        receiptNo,
        JSON.stringify(updatedHistory)
      );
    }

    const updatedRows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driver.id
    );

    res.json({ success: true, charge: updatedRows[0] });
  } catch (error) {
    console.error('[PlatformCharge] Record payment error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getMyPlatformCharge = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const driverId = req.user?.userId || req.user?.id;
    if (!driverId) {
      return res.status(401).json({ success: false, error: 'Driver authentication required' });
    }

    const config = await fetchConfigRow();
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driverId
    );
    const existing = rows[0] || null;

    if (existing) {
      return res.json({ success: true, config, charge: existing });
    }

    const configuredAmount = config.isActive ? Number(config.amount || 0) : 0;
    const virtualCharge =
      configuredAmount > 0
        ? {
            driverId,
            totalAmount: configuredAmount,
            paidAmount: 0,
            remainingAmount: configuredAmount,
            paymentStatus: 'PENDING',
            paymentMode: null,
            razorpayOrderId: null,
            razorpayPaymentId: null,
            receiptNo: null,
            paymentHistory: [],
          }
        : null;

    res.json({ success: true, config, charge: virtualCharge });
  } catch (error) {
    console.error('[PlatformCharge] Get my charge error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getAllDriverPlatformCharges = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const config = await fetchConfigRow();
    const existingCharges = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges ORDER BY "updatedAt" DESC`
    );

    const configuredAmount = config.isActive ? Number(config.amount || 0) : 0;
    let charges = existingCharges;

    if (configuredAmount > 0) {
      const recordedDriverIds = new Set(existingCharges.map((c) => c.driverId));
      const allDrivers = await prisma.driver.findMany({
        select: { id: true, name: true, phone: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      });

      const unpaidDrivers = allDrivers
        .filter((d) => !recordedDriverIds.has(d.id))
        .map((d) => ({
          id: `pending_${d.id}`,
          driverId: d.id,
          driverName: d.name,
          driverPhone: d.phone,
          totalAmount: configuredAmount,
          paidAmount: 0,
          remainingAmount: configuredAmount,
          paymentStatus: 'PENDING',
          paymentMode: null,
          razorpayOrderId: null,
          razorpayPaymentId: null,
          receiptNo: null,
          paymentHistory: [],
          createdAt: d.createdAt,
          updatedAt: d.createdAt,
        }));

      charges = [...existingCharges, ...unpaidDrivers];
    }

    res.json({ success: true, config, charges });
  } catch (error) {
    console.error('[PlatformCharge] Admin list error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getAdminDriverPlatformCharge = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const { driverId } = req.params;
    const config = await fetchConfigRow();
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driverId
    );
    const existing = rows[0] || null;
    if (existing) {
      return res.json({ success: true, config, charge: existing });
    }

    const configuredAmount = config.isActive ? Number(config.amount || 0) : 0;
    const virtualCharge =
      configuredAmount > 0
        ? {
            driverId,
            totalAmount: configuredAmount,
            paidAmount: 0,
            remainingAmount: configuredAmount,
            paymentStatus: 'PENDING',
            paymentHistory: [],
          }
        : null;

    res.json({ success: true, config, charge: virtualCharge });
  } catch (error) {
    console.error('[PlatformCharge] Admin get driver charge error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const recordAdminDriverPlatformCharge = async (req, res) => {
  try {
    await ensurePlatformChargesTables();
    const { driverId, paymentMethod = 'PENDING', transactionId = '', notes = '' } = req.body;
    if (!driverId) {
      return res.status(400).json({ success: false, error: 'driverId is required' });
    }

    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      select: { id: true, name: true, phone: true },
    });
    if (!driver) {
      return res.status(404).json({ success: false, error: 'Driver not found' });
    }

    const config = await fetchConfigRow();
    const totalAmount = config.isActive ? Number(config.amount || 0) : 0;
    if (totalAmount <= 0) {
      return res.json({ success: true, charge: null });
    }

    const method = String(paymentMethod || 'PENDING').toUpperCase();
    const isPaidNow = method === 'CASH' || method === 'UPI' || method === 'RAZORPAY';

    let receiptNo = null;
    let paymentId = null;
    let history = [];

    if (isPaidNow) {
      const countRows = await prisma.$queryRawUnsafe(
        `SELECT COALESCE(SUM(jsonb_array_length("paymentHistory")), 0)::int AS total FROM driver_platform_charges`
      );
      const nextSeq = Number(countRows?.[0]?.total || 0) + 1;
      receiptNo = `PC-${String(nextSeq).padStart(5, '0')}`;
      const cleanTxn = String(transactionId || '').trim();
      const cleanNotes = String(notes || '').trim();
      paymentId = cleanTxn || null;
      history = [
        {
          receiptNo,
          orderId: `${method}_ADMIN`,
          paymentId,
          notes: cleanNotes || null,
          amount: totalAmount,
          mode: method,
          paidAt: new Date().toISOString(),
        },
      ];
    }

    const existingRows = await prisma.$queryRawUnsafe(
      `SELECT id FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driver.id
    );

    if (existingRows.length > 0) {
      await prisma.$executeRawUnsafe(
        `UPDATE driver_platform_charges
         SET "driverName" = $1, "driverPhone" = $2, "totalAmount" = $3,
             "paidAmount" = $4, "remainingAmount" = $5, "paymentStatus" = $6,
             "paymentMode" = $7, "razorpayOrderId" = $8, "razorpayPaymentId" = $9,
             "receiptNo" = $10, "paymentHistory" = $11::jsonb, "updatedAt" = NOW()
         WHERE "driverId" = $12`,
        driver.name,
        driver.phone,
        totalAmount,
        isPaidNow ? totalAmount : 0,
        isPaidNow ? 0 : totalAmount,
        isPaidNow ? 'PAID' : 'PENDING',
        isPaidNow ? method : null,
        isPaidNow ? `${method}_ADMIN` : null,
        paymentId,
        receiptNo,
        JSON.stringify(history),
        driver.id
      );
    } else {
      const id = `dpc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO driver_platform_charges (
           id, "driverId", "driverName", "driverPhone", "totalAmount", "paidAmount",
           "remainingAmount", "paymentStatus", "paymentMode", "razorpayOrderId",
           "razorpayPaymentId", "receiptNo", "paymentHistory"
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)`,
        id,
        driver.id,
        driver.name,
        driver.phone,
        totalAmount,
        isPaidNow ? totalAmount : 0,
        isPaidNow ? 0 : totalAmount,
        isPaidNow ? 'PAID' : 'PENDING',
        isPaidNow ? method : null,
        isPaidNow ? `${method}_ADMIN` : null,
        paymentId,
        receiptNo,
        JSON.stringify(history)
      );
    }

    const updated = await prisma.$queryRawUnsafe(
      `SELECT * FROM driver_platform_charges WHERE "driverId" = $1 LIMIT 1`,
      driver.id
    );
    res.json({ success: true, charge: updated[0] });
  } catch (error) {
    console.error('[PlatformCharge] Admin record error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

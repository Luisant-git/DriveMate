import prisma from '../config/database.js';
import { derivePlanPricing } from '../utils/planPricing.js';
import { generatePackageReceiptPdfBuffer } from '../utils/packageReceiptPdf.js';
import { sendPackageReceiptInternal } from './whatsapp.controller.js';

// Helper function to update expired subscriptions
const updateExpiredSubscriptions = async (driverId = null) => {
  const whereClause = {
    status: 'ACTIVE',
    endDate: {
      lt: new Date()
    }
  };

  if (driverId) {
    whereClause.driverId = driverId;
  }

  await prisma.subscription.updateMany({
    where: whereClause,
    data: {
      status: 'EXPIRED'
    }
  });

  const maxDutiesWhere = {
    status: 'ACTIVE',
    maxDuties: { gt: 0 }
  };
  if (driverId) {
    maxDutiesWhere.driverId = driverId;
  }

  const activeSubs = await prisma.subscription.findMany({ where: maxDutiesWhere });
  const expiredIds = activeSubs.filter(s => s.dutiesCompleted >= s.maxDuties).map(s => s.id);

  if (expiredIds.length > 0) {
    await prisma.subscription.updateMany({
      where: { id: { in: expiredIds } },
      data: { status: 'EXPIRED' }
    });
  }

  // ── Auto-deactivate overdue partial payments (5-day limit exceeded) ──
  const overdueWhere = {
    status: 'ACTIVE',
    paymentStatus: 'PARTIAL',
    paymentDueDate: { lt: new Date() }
  };
  if (driverId) overdueWhere.driverId = driverId;

  await prisma.subscription.updateMany({
    where: overdueWhere,
    data: { status: 'CANCELLED', paymentStatus: 'OVERDUE' }
  });
};

const VALID_CATEGORIES = ['Silver', 'Silver Plus', 'Gold', 'Platinum', 'Diamond'];

export const resolvePlanCategory = (plan = {}) => {
  const currentCat = (plan.category || '').trim();
  if (currentCat.toLowerCase() === 'uncategorized') {
    return 'Uncategorized';
  }
  if (currentCat && !['general', 'all'].includes(currentCat.toLowerCase())) {
    return currentCat;
  }
  const name = (plan.name || '').toLowerCase();
  const desc = (plan.description || '').toLowerCase();
  const combined = `${name} ${desc}`;

  if (
    combined.includes('diamond') ||
    combined.includes('new - 72') ||
    combined.includes('new - 84') ||
    combined.includes('new - 96') ||
    combined.includes('new - 9') ||
    combined.includes('new - 11') ||
    combined.includes('new - 23')
  ) {
    return 'Diamond';
  }
  if (
    combined.includes('platinum') ||
    combined.includes('old - 36') ||
    combined.includes('old - 52') ||
    combined.includes('old - 63') ||
    combined.includes('old - 5') ||
    combined.includes('old - 7') ||
    combined.includes('old - 17') ||
    combined.includes('old - 18')
  ) {
    return 'Platinum';
  }
  if (combined.includes('gold')) {
    return 'Gold';
  }
  if (combined.includes('silver plus')) {
    return 'Silver Plus';
  }
  if (combined.includes('silver') || combined.includes('spare driver')) {
    return 'Silver';
  }
  if (combined.includes('monthly') || plan.type === 'MONTHLY') {
    return 'Monthly';
  }
  return 'Silver';
};

// Min hours, the min (base) rate and the extra per hour rate are the only
// numbers the admin form carries, so a real number in the body wins and
// anything missing falls back to what the description says. The excess amount
// is never taken from the body — it is always derived.
const pickNumber = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getSubscriptionCategories = async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      select: { category: true, name: true, description: true, type: true },
    });
    const dbCategories = plans
      .map((p) => resolvePlanCategory(p))
      .filter((c) => c && !['general', 'all', 'uncategorized'].includes(c.toLowerCase()));
    const allCategories = Array.from(new Set(dbCategories));
    res.json(allCategories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const renameSubscriptionCategory = async (req, res) => {
  try {
    const trimmedOld = (req.body?.oldName || '').trim();
    const trimmedNew = (req.body?.newName || '').trim();

    if (!trimmedOld || !trimmedNew) {
      return res.status(400).json({ error: 'Both old and new category names are required' });
    }
    if (['all', 'general', 'uncategorized'].includes(trimmedNew.toLowerCase())) {
      return res.status(400).json({ error: `"${trimmedNew}" is reserved and cannot be used as a category name` });
    }

    const plans = await prisma.subscriptionPlan.findMany({
      select: { id: true, category: true, name: true, description: true, type: true },
    });

    const existingConflict = plans.some((p) => {
      const resolved = resolvePlanCategory(p);
      return (
        resolved.toLowerCase() === trimmedNew.toLowerCase() &&
        resolved.toLowerCase() !== trimmedOld.toLowerCase()
      );
    });
    if (existingConflict) {
      return res.status(400).json({ error: `Category "${trimmedNew}" already exists` });
    }

    const matchingIds = plans
      .filter((p) => resolvePlanCategory(p).toLowerCase() === trimmedOld.toLowerCase())
      .map((p) => p.id);

    if (matchingIds.length > 0) {
      await prisma.subscriptionPlan.updateMany({
        where: { id: { in: matchingIds } },
        data: { category: trimmedNew },
      });
    }

    res.json({
      success: true,
      oldName: trimmedOld,
      newName: trimmedNew,
      updatedCount: matchingIds.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteSubscriptionCategory = async (req, res) => {
  try {
    const rawName = req.body?.name ?? req.query?.name ?? '';
    const trimmedName = String(rawName).trim();
    if (!trimmedName) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const reassignTo = (req.body?.reassignTo || '').trim() || 'Uncategorized';

    const plans = await prisma.subscriptionPlan.findMany({
      select: { id: true, category: true, name: true, description: true, type: true },
    });

    const matchingIds = plans
      .filter((p) => resolvePlanCategory(p).toLowerCase() === trimmedName.toLowerCase())
      .map((p) => p.id);

    if (matchingIds.length > 0) {
      await prisma.subscriptionPlan.updateMany({
        where: { id: { in: matchingIds } },
        data: { category: reassignTo },
      });
    }

    res.json({
      success: true,
      deletedCategory: trimmedName,
      movedTo: reassignTo,
      updatedCount: matchingIds.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const createSubscriptionPlan = async (req, res) => {
  try {
    const {
      category, name, duration, price, description, type, maxDuties,
      minHours, baseFare, extraPerHourRate,
    } = req.body;

    const planCategory = (category && typeof category === 'string' && category.trim()) ? category.trim() : 'Silver';

    const pricing = derivePlanPricing({ description, type });

    const plan = await prisma.subscriptionPlan.create({
      data: {
        category: planCategory,
        name,
        duration,
        price,
        description,
        type,
        maxDuties: maxDuties || 0,
        excessAmountPerRide: pricing.excessAmountPerRide,
        minHours: pickNumber(minHours, pricing.minHours),
        baseFare: pickNumber(baseFare, pricing.baseFare),
        extraPerHourRate: pickNumber(extraPerHourRate, pricing.extraPerHourRate),
      },
    });

    res.status(201).json(plan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getPlanSortValue = (plan) => {
  const lowerName = (plan.category || plan.name || '').toLowerCase();
  // "Silver Plus" sits above plain Silver but below Gold
  if (lowerName.includes('silver plus')) return 1.5;
  if (lowerName.includes('silver')) return 1;
  if (lowerName.includes('gold')) return 2;
  if (lowerName.includes('platinum')) return 3;
  if (lowerName.includes('diamond')) return 4;
  return 99;
};

const sortPlans = (plans) => {
  return plans.sort((a, b) => {
    const tierA = getPlanSortValue(a);
    const tierB = getPlanSortValue(b);

    if (tierA !== tierB) return tierA - tierB;
    if (a.duration !== b.duration) return (a.duration || 0) - (b.duration || 0);
    if (a.maxDuties !== undefined && b.maxDuties !== undefined && a.maxDuties !== b.maxDuties) {
      return (a.maxDuties || 0) - (b.maxDuties || 0);
    }
    return (a.price || 0) - (b.price || 0);
  });
};

export const getSubscriptionPlans = async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany();

    // Automatically resolve and persist any plan stuck under GENERAL or missing category
    for (const plan of plans) {
      const resolved = resolvePlanCategory(plan);
      if (plan.category !== resolved) {
        plan.category = resolved;
        prisma.subscriptionPlan.update({
          where: { id: plan.id },
          data: { category: resolved }
        }).catch((err) => console.error(`Failed to update category for plan ${plan.id}:`, err));
      }
    }

    const sortedPlans = sortPlans(plans);

    res.json(sortedPlans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateSubscriptionPlan = async (req, res) => {
  try {
    const id = (req.params.id);
    const { category, name, duration, price, description, type, isActive, maxDuties } = req.body;
    const { excessAmountPerRide: _ignoredExcess, minHours, baseFare, extraPerHourRate } = req.body;

    const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Plan not found' });

    const updateData = {};
    if (category !== undefined) {
      updateData.category = (typeof category === 'string' && category.trim()) ? category.trim() : 'Silver';
    }
    if (name !== undefined) updateData.name = name;
    if (duration !== undefined) updateData.duration = duration;
    if (price !== undefined) updateData.price = price;
    if (description !== undefined) updateData.description = description;
    if (type !== undefined) updateData.type = type;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (maxDuties !== undefined) updateData.maxDuties = maxDuties;

    // Whatever the description says applies to this save, unless the admin typed
    // a Min Hours, Min Rate or Extra/Hr Rate over the top of it in the package form.
    const pricing = derivePlanPricing({
      description: description !== undefined ? description : existing.description,
      type: type !== undefined ? type : existing.type,
    });
    updateData.excessAmountPerRide = pricing.excessAmountPerRide;
    updateData.minHours = pickNumber(minHours, pricing.minHours);
    updateData.baseFare = pickNumber(baseFare, pricing.baseFare);
    updateData.extraPerHourRate = pickNumber(extraPerHourRate, pricing.extraPerHourRate);

    const plan = await prisma.subscriptionPlan.update({
      where: { id },
      data: updateData,
    });

    res.json(plan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};


export const deleteSubscriptionPlan = async (req, res) => {
  try {
    const id = req.params.id;
    const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Package not found' });
    }

    const subCount = await prisma.subscription.count({ where: { planId: id } });
    if (subCount > 0) {
      return res.status(400).json({
        error: `Cannot delete "${existing.name}" because ${subCount} driver subscription(s) are linked to it. Deactivate it instead.`,
      });
    }

    await prisma.subscriptionPlan.delete({ where: { id } });
    res.json({ success: true, message: 'Package deleted successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
const formatBillNumber = (seq) => `REC-${String(seq).padStart(4, '0')}`;

const attachBillDataList = async (subs) => {
  if (!subs || subs.length === 0) return [];
  const allIds = await prisma.subscription.findMany({
    select: { id: true },
    orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
  });
  const indexMap = new Map(allIds.map((row, idx) => [row.id, idx + 1]));

  let txnMap = new Map();
  try {
    const subIds = subs.map((s) => s.id).filter(Boolean);
    if (subIds.length > 0) {
      const txnRows = await prisma.$queryRawUnsafe(
        `SELECT "referenceId", "paymentId" FROM razorpay_payment_logs
         WHERE "status" = 'CAPTURED' AND "paymentId" IS NOT NULL AND "referenceId" = ANY($1::text[])
         ORDER BY "updatedAt" DESC`,
        subIds
      );
      for (const r of txnRows || []) {
        if (r.referenceId && !txnMap.has(r.referenceId)) {
          txnMap.set(r.referenceId, r.paymentId);
        }
      }
    }
  } catch {
    // Table may not exist yet before first Razorpay order
  }

  return subs.map((sub) => ({
    ...sub,
    billNumber: formatBillNumber(indexMap.get(sub.id) || 1),
    transactionId: sub.transactionId || txnMap.get(sub.id) || null,
  }));
};

const attachBillData = async (sub) => {
  const [withBill] = await attachBillDataList([sub]);
  return withBill;
};

const sendPackageReceiptToDriverWhatsApp = async (subWithBill) => {
  try {
    const phone = subWithBill?.driver?.phone;
    if (!phone) return;
    const pdfBuffer = await generatePackageReceiptPdfBuffer(subWithBill);
    const billNo = subWithBill.billNumber || `REC-${String(subWithBill.id || '').slice(-4).toUpperCase() || '0001'}`;
    const paidAmt = Math.round(Number(subWithBill.paidAmount ?? subWithBill.amount ?? 0));
    const planName = subWithBill.plan?.name || 'Driver Package';
    const driverName = subWithBill.driver?.name || 'Driver';

    await sendPackageReceiptInternal(
      phone,
      {
        driverName,
        packageName: planName,
        billNo,
        amountPaid: String(paidAmt),
      },
      { buffer: pdfBuffer, filename: `${billNo}.pdf` }
    );
  } catch (err) {
    console.error('[Subscription] Failed to send package receipt WhatsApp:', err.message);
  }
};

export const purchaseSubscription = async (req, res) => {
  try {
    const { planId, paymentMethod, paidAmount, transactionId } = req.body;
    const driverId = req.user.userId;

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const paid = paidAmount !== undefined ? parseFloat(paidAmount) : plan.price;
    if (isNaN(paid) || paid <= 0) return res.status(400).json({ error: 'Invalid paid amount' });
    if (paid > plan.price) return res.status(400).json({ error: `Paid amount cannot exceed plan price ₹${plan.price}` });

    const isPartial = paid < plan.price;

    // Pay Later (partial payment) is unlocked per driver by the admin.
    // Until then the driver can only pay the full amount.
    if (isPartial) {
      const driver = await prisma.driver.findUnique({
        where: { id: driverId },
        select: { payLaterAllowed: true },
      });
      if (!driver?.payLaterAllowed) {
        return res.status(403).json({
          error: 'Pay Later is not approved for your account yet. Please pay the full amount or contact the admin.',
        });
      }
    }

    const remaining = isPartial ? parseFloat((plan.price - paid).toFixed(2)) : 0;
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + plan.duration * 24 * 60 * 60 * 1000);
    const paymentDueDate = isPartial ? new Date(startDate.getTime() + 5 * 24 * 60 * 60 * 1000) : null;

    // Cancel existing active subscription of the same planId if any
    await prisma.subscription.updateMany({
      where: { driverId, planId, status: 'ACTIVE' },
      data: { status: 'CANCELLED' },
    });

    const subscription = await prisma.subscription.create({
      data: {
        driverId,
        planId,
        startDate,
        endDate,
        amount: plan.price,
        paidAmount: paid,
        remainingAmount: remaining,
        paymentMethod: paymentMethod || 'CASH',
        paymentStatus: isPartial ? 'PARTIAL' : 'PAID',
        paymentDueDate,
        status: 'ACTIVE',
        maxDuties: plan.maxDuties || 0,
      },
      include: {
        plan: true,
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    if (transactionId) {
      await prisma.$executeRawUnsafe(
        `UPDATE razorpay_payment_logs SET "referenceId" = $1, "updatedAt" = NOW() WHERE "paymentId" = $2`,
        subscription.id,
        String(transactionId)
      ).catch(() => { });
      subscription.transactionId = transactionId;
    }

    const withBill = await attachBillData(subscription);
    res.status(201).json(withBill);
    sendPackageReceiptToDriverWhatsApp(withBill);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getActivePackagesForDrivers = async (req, res) => {
  try {
    const packages = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true
      }
    });

    const sortedPackages = sortPlans(packages);

    res.json({ success: true, packages: sortedPackages });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// ── Excess amount (admin cut per completed ride) ──────────────────────
// Single source of truth used by the admin ledger, the settlement endpoint
// and the driver subscription responses.
//   rate  → SubscriptionPlan.excessAmountPerRide (set in Admin → Packages)
//   total → amount recorded on each completed ride (Booking.adminCommission)
//           falling back to rate × rides for rows completed before the field existed
//   due   → total − already collected
// Queries attach _totalAdminCommission / _completedRidesCount to avoid N+1 lookups.
export const resolveExcess = (sub) => {
  if (!sub) return { perRide: 0, rides: 0, total: 0, paid: 0, due: 0 };
  const perRide = sub.plan?.excessAmountPerRide || 0;
  const rides = sub._completedRidesCount !== undefined
    ? sub._completedRidesCount
    : (sub.dutiesCompleted || 0);
  const recorded = sub._totalAdminCommission || 0;
  const total = recorded > 0 ? recorded : perRide * rides;
  const paid = sub.commissionPaid || 0;
  return { perRide, rides, total, paid, due: Math.max(0, total - paid) };
};

// A plan that was rejected or cancelled never granted duties, so no completed
// ride can be charged against it. Only ACTIVE / EXPIRED plans accrue excess.
const DELIVERED_PLAN_STATUSES = ['ACTIVE', 'EXPIRED'];
export const isPlanDelivered = (status) =>
  DELIVERED_PLAN_STATUSES.includes(String(status || '').toUpperCase());

export const attachExcessData = (sub) => {
  if (!sub) return sub;
  const { perRide, rides, total, paid, due } = resolveExcess(sub);
  // Strip internal fields so they don't leak into the API response
  const { _totalAdminCommission, _completedRidesCount, ...rest } = sub;
  return {
    ...rest,
    excessPerRide: perRide,
    dutiesCompleted: rides,
    totalExcess: total,
    excessPaid: paid,
    excessDue: due,
  };
};
export const getAllSubscriptions = async (req, res) => {
  try {
    // Update expired subscriptions
    await updateExpiredSubscriptions();

    const subscriptions = await prisma.subscription.findMany({
      include: {
        driver: {
          select: { name: true, phone: true }
        },
        plan: true
      },
      orderBy: { startDate: 'desc' }
    });

    // For each subscription, sum adminCommission from completed bookings
    // that fall within the subscription period for that driver
    const enriched = await Promise.all(subscriptions.map(async (sub) => {
      // Rejected / cancelled plans never accrued any excess amount
      if (!isPlanDelivered(sub.status)) {
        return { ...sub, _totalAdminCommission: 0, _completedRidesCount: 0 };
      }
      const completedBookings = await prisma.booking.findMany({
        where: {
          driverId: sub.driverId,
          status: 'COMPLETED',
          completedAt: {
            gte: sub.startDate,
            lte: sub.endDate,
          },
        },
        select: { adminCommission: true }
      });
      const totalAdminCommission = completedBookings.reduce(
        (sum, b) => sum + (b.adminCommission || 0), 0
      );
      const completedRidesCount = completedBookings.length;
      return { ...sub, _totalAdminCommission: totalAdminCommission, _completedRidesCount: completedRidesCount };
    }));

    res.json({ success: true, subscriptions: await attachBillDataList(enriched.map(attachExcessData)) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const rejectSubscription = async (req, res) => {
  try {
    const { id } = req.params;

    const subscription = await prisma.subscription.update({
      where: { id },
      data: { status: 'REJECTED' },
      include: {
        driver: {
          select: {
            name: true,
            phone: true
          }
        },
        plan: true
      }
    });

    res.json({ success: true, subscription });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Admin toggle to put a subscription back in service, take it out of service or
// reject it outright. Activating a plan whose period already lapsed restarts it
// for the full plan duration, otherwise updateExpiredSubscriptions() would flip
// it straight back.
export const setSubscriptionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['ACTIVE', 'CANCELLED', 'REJECTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be ACTIVE, CANCELLED or REJECTED'
      });
    }

    const existing = await prisma.subscription.findUnique({
      where: { id },
      include: { plan: true }
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    if (existing.status === status) {
      return res.json({
        success: true,
        subscription: existing,
        message: `Subscription is already ${status.toLowerCase()}`
      });
    }

    const data = { status };

    if (status === 'ACTIVE' && existing.endDate < new Date()) {
      const start = new Date();
      const end = new Date(start);
      end.setDate(end.getDate() + (existing.plan?.duration || 0));
      data.startDate = start;
      data.endDate = end;
    }

    const updated = await prisma.subscription.update({
      where: { id },
      data,
      include: {
        driver: { select: { name: true, phone: true } },
        plan: true
      }
    });

    // An activated plan can still be auto-deactivated by the next refresh, so
    // tell the admin up front instead of letting the status silently revert.
    const reasons = [];
    if (status === 'ACTIVE') {
      if ((updated.maxDuties || 0) > 0 && updated.dutiesCompleted >= (updated.maxDuties || 0)) {
        reasons.push('all duties on this plan are already used');
      }
      if (updated.paymentStatus === 'OVERDUE' && updated.paymentDueDate && new Date(updated.paymentDueDate) < new Date()) {
        reasons.push('the payment is still overdue');
      }
    }

    res.json({
      success: true,
      subscription: updated,
      message: status === 'ACTIVE'
        ? 'Subscription activated'
        : status === 'REJECTED'
          ? 'Subscription rejected'
          : 'Subscription deactivated',
      warning: reasons.length
        ? `Subscription activated, but it will be deactivated automatically because ${reasons.join(' and ')}.`
        : undefined
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

export const getDriverSubscription = async (req, res) => {
  try {
    const driverId = req.user.userId;

    // Update expired subscriptions for this driver
    await updateExpiredSubscriptions(driverId);

    const activeSubscriptions = await prisma.subscription.findMany({
      where: {
        driverId,
        status: 'ACTIVE',
        endDate: { gte: new Date() }
      },
      include: { plan: true },
      orderBy: { startDate: 'desc' }
    });

    if (activeSubscriptions.length === 0) {
      return res.json(null);
    }

    // Attach the excess amount owed so the driver sees the same numbers as admin
    const enriched = await Promise.all(activeSubscriptions.map(async (sub) => {
      const completedBookings = await prisma.booking.findMany({
        where: {
          driverId: sub.driverId,
          status: 'COMPLETED',
          completedAt: { gte: sub.startDate, lte: sub.endDate },
        },
        select: { adminCommission: true },
      });
      const totalAdminCommission = completedBookings.reduce(
        (sum, b) => sum + (b.adminCommission || 0), 0
      );
      return { ...sub, _totalAdminCommission: totalAdminCommission, _completedRidesCount: completedBookings.length };
    }));
    const withExcess = await attachBillDataList(enriched.map(attachExcessData));

    // Attach all active subscriptions list while keeping primary fields top-level
    const responsePayload = {
      ...withExcess[0],
      activeSubscriptions: withExcess
    };

    res.json(responsePayload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getDriverAllActiveSubscriptions = async (req, res) => {
  try {
    const driverId = req.user.userId;
    await updateExpiredSubscriptions(driverId);
    const activeSubscriptions = await prisma.subscription.findMany({
      where: {
        driverId,
        status: 'ACTIVE',
        endDate: { gte: new Date() }
      },
      include: { plan: true },
      orderBy: { startDate: 'desc' }
    });
    res.json({ success: true, subscriptions: await attachBillDataList(activeSubscriptions.map(attachExcessData)) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Return all package bills (active, expired, cancelled) for the logged-in driver
export const getDriverSubscriptionBills = async (req, res) => {
  try {
    const driverId = req.user.userId;
    await updateExpiredSubscriptions(driverId);

    const subscriptions = await prisma.subscription.findMany({
      where: { driverId },
      include: {
        plan: true,
        driver: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { startDate: 'desc' },
    });

    res.json({
      success: true,
      bills: await attachBillDataList(subscriptions),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const adminCreateSubscription = async (req, res) => {
  try {
    const { driverId, planId, paidAmount, paymentMethod } = req.body;

    if (!driverId || !planId || !paidAmount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }

    const paid = parseFloat(paidAmount);
    if (paid <= 0 || paid > plan.price) {
      return res.status(400).json({ success: false, error: 'Invalid paid amount' });
    }

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + plan.duration * 24 * 60 * 60 * 1000);

    // Cancel existing active subscription of the same planId for this driver
    await prisma.subscription.updateMany({
      where: { driverId, planId, status: 'ACTIVE' },
      data: { status: 'CANCELLED' }
    });

    const subscription = await prisma.subscription.create({
      data: {
        driverId,
        planId,
        startDate,
        endDate,
        amount: plan.price,
        paidAmount: paid,
        remainingAmount: plan.price - paid,
        paymentMethod: paymentMethod || 'CASH',
        isAdminCreated: true,
        paymentStatus: paid < plan.price ? 'PARTIAL' : 'PAID',
        paymentDueDate: paid < plan.price ? new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) : null,
        status: 'ACTIVE',
        maxDuties: plan.maxDuties || 0,
      },
      include: { plan: true, driver: true }
    });

    res.json({ success: true, subscription });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

export const updateSubscriptionPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { additionalPayment } = req.body;

    if (!additionalPayment || additionalPayment <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid payment amount' });
    }

    const subscription = await prisma.subscription.findUnique({ where: { id } });
    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    const newPaidAmount = (subscription.paidAmount || 0) + parseFloat(additionalPayment);
    const newRemainingAmount = Math.max(0, subscription.amount - newPaidAmount);
    const nowFullyPaid = newRemainingAmount <= 0;

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
        paymentStatus: nowFullyPaid ? 'PAID' : 'PARTIAL',
        paymentDueDate: nowFullyPaid ? null : subscription.paymentDueDate,
      },
      include: { plan: true, driver: true }
    });

    res.json({ success: true, subscription: updated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Driver pays remaining amount on their own partial subscription
export const payRemainingAmount = async (req, res) => {
  try {
    const { id } = req.params;
    const { paidAmount, paymentMethod, transactionId } = req.body;
    const driverId = req.user.userId;

    const subscription = await prisma.subscription.findUnique({
      where: { id },
      include: { plan: true }
    });

    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }
    if (subscription.driverId !== driverId) {
      return res.status(403).json({ success: false, error: 'Not your subscription' });
    }
    if (subscription.paymentStatus === 'PAID') {
      return res.status(400).json({ success: false, error: 'Subscription is already fully paid' });
    }

    const payment = parseFloat(paidAmount);
    const remaining = subscription.remainingAmount || 0;
    if (isNaN(payment) || payment <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid payment amount' });
    }
    if (payment > remaining) {
      return res.status(400).json({ success: false, error: `Payment cannot exceed remaining amount ₹${remaining}` });
    }

    const newPaid = (subscription.paidAmount || 0) + payment;
    const newRemaining = Math.max(0, remaining - payment);
    const fullyPaid = newRemaining <= 0;

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        paidAmount: newPaid,
        remainingAmount: newRemaining,
        paymentStatus: fullyPaid ? 'PAID' : 'PARTIAL',
        paymentDueDate: fullyPaid ? null : subscription.paymentDueDate,
        ...(paymentMethod && { paymentMethod }),
      },
      include: {
        plan: true,
        driver: { select: { id: true, name: true, phone: true } },
      }
    });

    if (transactionId) {
      await prisma.$executeRawUnsafe(
        `UPDATE razorpay_payment_logs SET "referenceId" = $1, "updatedAt" = NOW() WHERE "paymentId" = $2`,
        updated.id,
        String(transactionId)
      ).catch(() => { });
      updated.transactionId = transactionId;
    }

    const withBill = await attachBillData(updated);
    res.json({ success: true, subscription: withBill });
    sendPackageReceiptToDriverWhatsApp(withBill);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Admin collects / settles the excess amount owed for completed rides
export const settleDriverCommission = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, paymentMethod } = req.body;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid settlement amount' });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { id },
      include: { plan: true, driver: true }
    });

    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    // Sum actual adminCommission from completed bookings in this subscription period
    // (rejected / cancelled plans never accrued any excess amount)
    const completedBookings = isPlanDelivered(subscription.status)
      ? await prisma.booking.findMany({
        where: {
          driverId: subscription.driverId,
          status: 'COMPLETED',
          completedAt: { gte: subscription.startDate, lte: subscription.endDate },
        },
        select: { adminCommission: true }
      })
      : [];
    const totalCommission = completedBookings.reduce((sum, b) => sum + (b.adminCommission || 0), 0);
    const completedRidesCount = completedBookings.length;
    // Same helper as the ledger so the validated due matches the displayed due
    const { due: currentDue } = resolveExcess({
      ...subscription,
      _totalAdminCommission: totalCommission,
      _completedRidesCount: completedRidesCount,
    });

    if (parsedAmount > currentDue) {
      return res.status(400).json({
        success: false,
        error: `Settlement amount cannot exceed current excess due (₹${currentDue})`
      });
    }

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        commissionPaid: { increment: parsedAmount }
      },
      include: { plan: true, driver: true }
    });

    res.json({
      success: true,
      subscription: attachExcessData({ ...updated, _totalAdminCommission: totalCommission, _completedRidesCount: completedRidesCount }),
      message: `Successfully collected excess amount of ₹${parsedAmount}`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
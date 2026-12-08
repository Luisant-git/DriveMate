import prisma from '../config/database.js';
import { sendTripCompletedInternal, sendTripReceiptPdfWhatsApp } from './whatsapp.controller.js';
import { computeRideSplit } from '../utils/planPricing.js';
import { generateTripReceiptPdfBuffer, attachTripReceiptNumbers, attachTripReceiptNumber } from '../utils/tripReceiptPdf.js';

// Customer creates a trip
export const createTrip = async (req, res) => {
  try {
    const { pickupLocation, dropLocation, startDate, startTime, duration, packageType, estimatedCost } = req.body;
    const customerId = req.user.id;

    const trip = await prisma.trip.create({
      data: {
        customerId,
        fromLocation: pickupLocation,
        toLocation: dropLocation,
        packageType: packageType || 'LOCAL',
        duration: duration || '1 day',
        startDate: new Date(`${startDate}T${startTime}`),
        status: 'UPCOMING',
        totalAmount: estimatedCost || 0,
      },
      include: {
        customer: true,
      },
    });

    res.status(201).json({ success: true, trip });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Get available trips for drivers - DISABLED (Admin assigns bookings)
export const getAvailableTrips = async (req, res) => {
  try {
    // Return empty array - drivers don't see available trips anymore
    // Only admin assigns bookings through the booking workflow
    res.json({ success: true, trips: [] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get driver's trips (accepted/ongoing)
export const getDriverTrips = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const isLead = req.user.role === 'LEAD' || req.user.type === 'lead';

    console.log('getDriverTrips - userId:', userId, 'isLead:', isLead);

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          isLead ? { leadId: userId } : { driverId: userId },
          isLead
            ? { leadResponses: { some: { leadId: userId, status: 'REJECTED' } } }
            : { driverResponses: { some: { driverId: userId, status: 'CANCELLED' } } }
        ]
      },
      include: {
        customer: true,
      },
      orderBy: { startDateTime: 'desc' },
    });

    console.log('Found bookings for user:', bookings.length);

    const trips = bookings.map(booking => {
      const isCancelledByThisUser = isLead
        ? booking.leadId !== userId
        : booking.driverId !== userId;
      const isCancelledByThisDriver = isCancelledByThisUser;

      return {
        id: booking.id,
        customerId: booking.customerId,
        driverId: isLead ? (isCancelledByThisUser ? userId : booking.leadId) : (isCancelledByThisUser ? userId : booking.driverId),
        customer: booking.customer,
        pickupLocation: booking.pickupLocation,
        dropLocation: booking.dropLocation,
        type: booking.bookingType,
        serviceType: booking.serviceType,
        startDate: booking.startDateTime ? booking.startDateTime.toISOString().split('T')[0] : '',
        startTime: booking.startDateTime ? booking.startDateTime.toISOString().split('T')[1].substring(0, 5) : '',
        startDateTime: booking.startDateTime ? booking.startDateTime.toISOString() : null,
        createdAt: booking.createdAt ? booking.createdAt.toISOString() : new Date().toISOString(),
        duration: booking.duration,
        vehicleType: booking.vehicleType,
        estimateAmount: booking.estimateAmount,
        estimatedCost: booking.estimateAmount,
        status: isCancelledByThisUser ? 'CANCELLED' : booking.status,
        rating: booking.rating,
        feedback: booking.feedback,
        actualStartTime: booking.actualStartTime,
        completedAt: booking.completedAt || (booking.status === 'COMPLETED' ? booking.updatedAt : null),
        finalAmount: booking.finalAmount,
        cancellationRequested: isCancelledByThisUser ? false : booking.cancellationRequested,
        cancellationReason: isCancelledByThisUser ? (isLead ? 'Requested by Lead' : 'Requested by Driver') : booking.cancellationReason,
        updatedAt: booking.updatedAt,
        driverPayout: booking.driverPayout,
        adminCommission: booking.adminCommission,
        excessAmount: booking.adminCommission,
        minHours: booking.minHours,
        extraPerHourRate: booking.extraPerHourRate,
      };
    });

    res.json({ success: true, trips: await attachTripReceiptNumbers(trips) });
  } catch (error) {
    console.error('getDriverTrips error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get customer's trips
export const getCustomerTrips = async (req, res) => {
  try {
    const customerId = req.user.id;

    const trips = await prisma.trip.findMany({
      where: { customerId },
      include: {
        driver: true,
      },
      orderBy: { startDate: 'desc' },
    });

    res.json({ success: true, trips: await attachTripReceiptNumbers(trips) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Driver accepts a trip - DISABLED (Admin assigns bookings)
export const acceptTrip = async (req, res) => {
  try {
    // Drivers can't accept trips directly anymore
    // Only admin assigns bookings through the booking workflow
    res.status(403).json({
      success: false,
      error: 'Direct trip acceptance is disabled. Admin assigns bookings.'
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Driver/Lead completes a trip
export const completeTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId || req.user.id;
    const isLead = req.user.role === 'LEAD' || req.user.type === 'lead';

    console.log('Complete trip - userId:', userId, 'tripId:', tripId, 'isLead:', isLead);

    if (!userId) {
      return res.status(401).json({ success: false, error: 'User ID not found in request' });
    }

    const { finalAmount, otp } = req.body;

    // ── End OTP verification ──────────────────────────────────────────
    if (!otp) {
      return res.status(400).json({ success: false, error: 'OTP is required to complete the trip' });
    }
    const storedEndOtp = endOtpStore.get(tripId);
    if (!storedEndOtp) {
      return res.status(400).json({ success: false, error: 'OTP expired or not requested. Please send OTP again.' });
    }
    if (Date.now() > storedEndOtp.expiresAt) {
      endOtpStore.delete(tripId);
      return res.status(400).json({ success: false, error: 'OTP expired. Please request a new OTP.' });
    }
    if (otp !== storedEndOtp.otp) {
      return res.status(400).json({ success: false, error: 'Invalid OTP' });
    }
    // Valid — consume it
    endOtpStore.delete(tripId);
    // ─────────────────────────────────────────────────────────────────

    // Get the current booking to check actualStartTime
    const currentBooking = await prisma.booking.findUnique({ where: { id: tripId } });
    let calculatedDuration = currentBooking?.duration;

    if (currentBooking?.actualStartTime) {
      const start = new Date(currentBooking.actualStartTime);
      const end = new Date();
      const diffMs = end.getTime() - start.getTime();
      const hours = Math.floor(diffMs / 3600000);
      const minutes = Math.floor((diffMs % 3600000) / 60000);
      calculatedDuration = `${hours}h ${minutes}m`;
    }

    // ── Excess amount calculation ────────────────────────────────────
    // The cut is derived, never typed: ₹250 on every ride, and beyond the
    // ₹700 reference bill (₹450 fare + ₹250) the extra splits 90/10 — the
    // driver keeps ₹90 of each ₹100 and ₹10 is added to the excess
    // (see utils/planPricing.js). Min hours and the extra per hour rate come
    // from the plan description, so the completed trip card can show the same
    // three numbers this writes.
    let adminCommission = null;
    let driverPayout = null;
    let minHoursVal = null;
    let extraPerHourRate = null;

    try {
      // Get the driver's active subscription plan
      const activePlan = isLead
        ? await prisma.leadSubscription.findFirst({
          where: { leadId: userId, status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { startDate: 'desc' }
        })
        : await prisma.subscription.findFirst({
          where: { driverId: userId, status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { startDate: 'desc' }
        });

      // No active plan means no cut at all — never take ₹250 from a driver
      // who is not on a package.
      if (activePlan?.plan) {
        const split = computeRideSplit({ plan: activePlan.plan, collected: finalAmount });

        adminCommission = split.excessAmount;
        driverPayout = split.driverPayout;
        if (split.minHours > 0) minHoursVal = split.minHours;
        if (split.extraPerHourRate > 0) extraPerHourRate = split.extraPerHourRate;

        console.log(`[Excess] Plan: ${activePlan.plan.name}, collected: ₹${split.collected}, excess: ₹${split.excessAmount}, driverPayout: ₹${split.driverPayout}`);
      }
    } catch (commErr) {
      console.error('[Excess] Error calculating excess amount:', commErr.message);
    }

    // Update booking status to completed
    const booking = await prisma.booking.update({
      where: {
        id: tripId,
      },
      data: {
        status: 'COMPLETED',
        ...(isLead ? { leadId: userId } : { driverId: userId }),
        ...(finalAmount !== undefined && { finalAmount: parseFloat(finalAmount) }),
        ...(calculatedDuration && { duration: calculatedDuration }),
        ...(adminCommission !== null && { adminCommission }),
        ...(driverPayout !== null && { driverPayout }),
        ...(minHoursVal !== null && { minHours: minHoursVal }),
        ...(extraPerHourRate !== null && { extraPerHourRate }),
      },
      include: {
        customer: true,
        driver: true,
        lead: true,
      },
    });

    // Manually set completedAt using raw SQL and ISOString to ensure UTC is saved in the DB
    await prisma.$executeRawUnsafe(`UPDATE bookings SET "completedAt" = $1::timestamp WHERE id = $2`, new Date().toISOString(), tripId);

    // Update driver or lead's completed trips count
    if (isLead) {
      await prisma.lead.update({
        where: { id: userId },
        data: {
          totalRides: { increment: 1 },
        },
      });

      await prisma.leadSubscription.updateMany({
        where: { leadId: userId, status: 'ACTIVE' },
        data: { dutiesCompleted: { increment: 1 } },
      });
    } else {
      await prisma.driver.update({
        where: { id: userId },
        data: {
          totalRides: { increment: 1 },
        },
      });

      // Increment dutiesCompleted for the matching active subscription
      const driverSubs = await prisma.subscription.findMany({
        where: { driverId: userId, status: 'ACTIVE', endDate: { gte: new Date() } },
        include: { plan: true },
        orderBy: { startDate: 'desc' }
      });

      if (driverSubs.length > 0) {
        const bType = ((booking && (booking.selectedPackageType || booking.serviceType || booking.tripType)) || '').toLowerCase();
        let targetSub = driverSubs.find(s => {
          if (!s.plan) return false;
          const pType = (s.plan.type || '').toLowerCase();
          const pName = (s.plan.name || '').toLowerCase();
          const pCat = (s.plan.category || '').toLowerCase();
          return (bType.includes('outstation') && (pType.includes('outstation') || pName.includes('outstation'))) ||
            (bType.includes('local') && (pType.includes('local') || pName.includes('local'))) ||
            (pCat && bType.includes(pCat));
        });

        if (!targetSub) {
          targetSub = driverSubs.find(s => !s.maxDuties || s.maxDuties === 0 || s.dutiesCompleted < s.maxDuties) || driverSubs[0];
        }

        if (targetSub) {
          const updatedDuties = (targetSub.dutiesCompleted || 0) + 1;
          const isNowExpired = targetSub.maxDuties > 0 && updatedDuties >= targetSub.maxDuties;
          await prisma.subscription.update({
            where: { id: targetSub.id },
            data: {
              dutiesCompleted: { increment: 1 },
              status: isNowExpired ? 'EXPIRED' : 'ACTIVE'
            }
          });
        }
      }
    }

    // Transform to trip format
    const trip = {
      id: booking.id,
      customerId: booking.customerId,
      driverId: booking.driverId,
      leadId: booking.leadId,
      customer: booking.customer,
      driver: booking.driver,
      lead: booking.lead,
      pickupLocation: booking.pickupLocation,
      dropLocation: booking.dropLocation,
      type: booking.bookingType,
      serviceType: booking.serviceType,
      startDate: booking.startDateTime.toISOString().split('T')[0],
      startTime: booking.startDateTime.toISOString().split('T')[1].substring(0, 5),
      duration: booking.duration,
      vehicleType: booking.vehicleType,
      estimateAmount: booking.estimateAmount,
      estimatedCost: booking.estimateAmount,
      finalAmount: booking.finalAmount,
      status: 'COMPLETED',
      driverPayout: booking.driverPayout,
      adminCommission: booking.adminCommission,
      excessAmount: booking.adminCommission,
      minHours: booking.minHours,
      extraPerHourRate: booking.extraPerHourRate,
    };

    const tripWithReceipt = await attachTripReceiptNumber(trip);
    res.json({ success: true, trip: tripWithReceipt });

    // Send WhatsApp completion notification automatically to Customer and Driver/Lead
    try {
      const whatsappParams = {
        customerName: booking.customer?.name || 'Customer',
        pickup: booking.pickupLocation || 'Pickup',
        destination: booking.dropLocation || 'Drop',
        amount: String(booking.finalAmount || booking.estimateAmount || 0)
      };

      const recipients = [];
      const customerWa = booking.customer?.whatsappNumber || booking.customer?.phone;
      if (customerWa) {
        recipients.push({
          role: 'customer',
          phone: customerWa,
          name: booking.customer?.name || 'Customer',
        });
      }

      const partnerPhone = booking.driver?.phone || booking.lead?.phone;
      if (partnerPhone && partnerPhone !== customerWa) {
        recipients.push({
          role: isLead ? 'lead' : 'driver',
          phone: partnerPhone,
          name: booking.driver?.name || booking.lead?.name || 'Driver',
        });
      }

      if (recipients.length > 0) {
        console.log('[TripController] Sending automatic WhatsApp trip_completed notifications:', recipients);
        let pdfBuffer = null;
        try {
          pdfBuffer = await generateTripReceiptPdfBuffer({
            ...booking,
            receiptNumber: tripWithReceipt.receiptNumber,
            transactionId: tripWithReceipt.transactionId,
          });
        } catch (pdfErr) {
          console.error('[TripController] PDF generation error:', pdfErr.message);
        }

        const receiptNo = tripWithReceipt.receiptNumber || booking.bookingNo || `TRIP-${String(booking.id || '').slice(-4).toUpperCase() || '0001'}`;
        const receiptPdf = pdfBuffer ? { buffer: pdfBuffer, filename: `${receiptNo}.pdf` } : null;

        await Promise.allSettled(
          recipients.map((r) =>
            sendTripCompletedInternal(
              r.phone,
              { ...whatsappParams, customerName: r.name },
              receiptPdf
            )
          )
        );
      }
    } catch (whatsappError) {
      console.error('[TripController] Failed to send WhatsApp completion notification:', whatsappError.message);
    }
  } catch (error) {
    console.error('Complete trip error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
};

// In-memory OTP store for trip starts
const startOtpStore = new Map();

// In-memory OTP store for trip ends
const endOtpStore = new Map();

// Send OTP to customer for starting trip
export const sendStartOtp = async (req, res) => {
  try {
    const { tripId } = req.params;
    const booking = await prisma.booking.findUnique({
      where: { id: tripId },
      include: { customer: true }
    });

    if (!booking || !booking.customer || !booking.customer.phone) {
      return res.status(400).json({ success: false, error: 'Customer phone not found' });
    }

    const phone = booking.customer.phone;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    startOtpStore.set(tripId, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes
    });

    console.log(`[Trip] Start OTP for Trip ${tripId} (Phone: ${phone}): ${otp}`);

    try {
      // We dynamically import to avoid circular dependency issues if any
      const { customerLoginOtp } = await import('./whatsapp.controller.js');
      const mockReq = { body: { phone, otp } };
      const mockRes = {
        json: (data) => console.log('[WhatsApp] Success:', data.message),
        status: (code) => ({ json: (data) => console.error('[WhatsApp] Error:', data.error) })
      };

      await customerLoginOtp(mockReq, mockRes);
      console.log(`[Trip] WhatsApp Start OTP sent successfully to ${phone}`);
    } catch (whatsappError) {
      console.error('[Trip] WhatsApp Start OTP Error:', whatsappError.message);
    }

    res.json({ success: true, message: 'OTP sent to customer successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Driver/Lead starts a trip
export const startTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { carFrontPhoto, carBackPhoto, otp } = req.body;
    const userId = req.user.userId || req.user.id;
    const isLead = req.user.role === 'LEAD' || req.user.type === 'lead';

    if (!otp) {
      return res.status(400).json({ success: false, error: 'OTP is required' });
    }

    const storedOtpData = startOtpStore.get(tripId);
    if (!storedOtpData) {
      return res.status(400).json({ success: false, error: 'OTP expired or not requested' });
    }
    if (Date.now() > storedOtpData.expiresAt) {
      startOtpStore.delete(tripId);
      return res.status(400).json({ success: false, error: 'OTP expired. Please request a new OTP.' });
    }
    if (otp !== storedOtpData.otp) {
      return res.status(400).json({ success: false, error: 'Invalid OTP' });
    }

    // OTP is valid, proceed
    startOtpStore.delete(tripId);

    console.log('Start trip - userId:', userId, 'tripId:', tripId);

    if (!userId) {
      return res.status(401).json({ success: false, error: 'User ID not found in request' });
    }

    const currentBooking = await prisma.booking.findUnique({
      where: { id: tripId },
      select: { status: true }
    });

    const booking = await prisma.booking.update({
      where: {
        id: tripId,
      },
      data: {
        status: 'ONGOING',
        ...(currentBooking?.status !== 'ONGOING' && { actualStartTime: new Date() }),
        ...(carFrontPhoto && { carFrontPhoto }),
        ...(carBackPhoto && { carBackPhoto }),
      },
    });

    res.status(200).json({ success: true, trip: booking });
  } catch (error) {
    console.error('startTrip error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
};

// Send OTP to customer for ending trip
export const sendEndOtp = async (req, res) => {
  try {
    const { tripId } = req.params;
    const booking = await prisma.booking.findUnique({
      where: { id: tripId },
      include: { customer: true }
    });

    if (!booking || !booking.customer || !booking.customer.phone) {
      return res.status(400).json({ success: false, error: 'Customer phone not found' });
    }

    const phone = booking.customer.phone;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    endOtpStore.set(tripId, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000 // 10 minutes
    });

    console.log(`[Trip] End OTP for Trip ${tripId} (Phone: ${phone}): ${otp}`);

    try {
      const { customerLoginOtp } = await import('./whatsapp.controller.js');
      const mockReq = { body: { phone, otp } };
      const mockRes = {
        json: (data) => console.log('[WhatsApp] End OTP Success:', data.message),
        status: (code) => ({ json: (data) => console.error('[WhatsApp] End OTP Error:', data.error) })
      };
      await customerLoginOtp(mockReq, mockRes);
      console.log(`[Trip] WhatsApp End OTP sent successfully to ${phone}`);
    } catch (whatsappError) {
      console.error('[Trip] WhatsApp End OTP Error:', whatsappError.message);
    }

    res.json({ success: true, message: 'End OTP sent to customer successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update trip status (generic)
export const updateTripStatus = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { status } = req.body;

    const updateData = { status };

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }

    const trip = await prisma.trip.update({
      where: { id: tripId },
      data: updateData,
      include: {
        customer: true,
        driver: true,
      },
    });

    res.json({ success: true, trip });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Driver cancels a trip
export const cancelTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId || req.user.id;
    const isLead = req.user.role === 'LEAD' || req.user.type === 'lead';

    console.log('Cancel trip - userId:', userId, 'tripId:', tripId);

    // Update booking status to cancelled
    const booking = await prisma.booking.update({
      where: {
        id: tripId,
      },
      data: {
        status: 'CANCELLED',
      },
      include: {
        customer: true,
        driver: true,
      },
    });

    // If intentionally cancels, it counts as a used duty from their package
    if (isLead) {
      await prisma.leadSubscription.updateMany({
        where: { leadId: userId, status: 'ACTIVE' },
        data: { dutiesCompleted: { increment: 1 } },
      });

      // Also increment their total trips count to reflect the consumed duty
      await prisma.lead.update({
        where: { id: userId },
        data: { totalRides: { increment: 1 } },
      });
    } else {
      const driverSubs = await prisma.subscription.findMany({
        where: { driverId: userId, status: 'ACTIVE', endDate: { gte: new Date() } },
        include: { plan: true },
        orderBy: { startDate: 'desc' }
      });

      if (driverSubs.length > 0) {
        let targetSub = driverSubs.find(s => !s.maxDuties || s.maxDuties === 0 || s.dutiesCompleted < s.maxDuties) || driverSubs[0];
        if (targetSub) {
          const updatedDuties = (targetSub.dutiesCompleted || 0) + 1;
          const isNowExpired = targetSub.maxDuties > 0 && updatedDuties >= targetSub.maxDuties;
          await prisma.subscription.update({
            where: { id: targetSub.id },
            data: {
              dutiesCompleted: { increment: 1 },
              status: isNowExpired ? 'EXPIRED' : 'ACTIVE'
            }
          });
        }
      }

      // Also increment their total trips count to reflect the consumed duty
      await prisma.driver.update({
        where: { id: userId },
        data: { totalRides: { increment: 1 } },
      });
    }

    res.json({ success: true, message: 'Trip cancelled successfully' });
  } catch (error) {
    console.error('Cancel trip error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
};

export const getUpcomingTrips = async (req, res) => {
  try {
    const trips = await prisma.trip.findMany({
      where: { status: 'UPCOMING' },
      include: { customer: true, driver: true },
      orderBy: { startDate: 'asc' },
    });
    res.json({ success: true, trips: await attachTripReceiptNumbers(trips) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getCompletedTrips = async (req, res) => {
  try {
    const trips = await prisma.trip.findMany({
      where: { status: 'COMPLETED' },
      include: { customer: true, driver: true },
      orderBy: { completedAt: 'desc' },
    });
    res.json({ success: true, trips: await attachTripReceiptNumbers(trips) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const requestCancelTrip = async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId || req.user.id;
    const isLead = req.user.role === 'LEAD' || req.user.type === 'lead';

    const booking = await prisma.booking.findFirst({
      where: { id: tripId, ...(isLead ? { leadId: userId } : { driverId: userId }) }
    });

    if (!booking) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: tripId },
      data: {
        cancellationRequested: true,
        cancellationReason: 'Requested by Driver'
      }
    });

    res.json({ success: true, booking: updatedBooking });
  } catch (error) {
    console.error('Request cancel error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
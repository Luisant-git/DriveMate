import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import prisma from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const formatTripReceiptNumber = (seq) => `TRIP-${String(seq).padStart(4, '0')}`;

export const attachTripReceiptNumbers = async (items) => {
  if (!items || items.length === 0) return [];
  const allIds = await prisma.booking.findMany({
    select: { id: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  const indexMap = new Map(allIds.map((row, idx) => [row.id, idx + 1]));

  let txnMap = new Map();
  try {
    const bookingIds = items.map((i) => i.id).filter(Boolean);
    if (bookingIds.length > 0) {
      const txnRows = await prisma.$queryRawUnsafe(
        `SELECT "referenceId", "paymentId" FROM razorpay_payment_logs
         WHERE "status" = 'CAPTURED' AND "paymentId" IS NOT NULL AND "referenceId" = ANY($1::text[])
         ORDER BY "updatedAt" DESC`,
        bookingIds
      );
      for (const r of txnRows || []) {
        if (r.referenceId && !txnMap.has(r.referenceId)) {
          txnMap.set(r.referenceId, r.paymentId);
        }
      }
    }
  } catch {
    // Table may not exist yet
  }

  return items.map((item) => {
    const seq = indexMap.get(item.id);
    return {
      ...item,
      receiptNumber: seq ? formatTripReceiptNumber(seq) : (item.receiptNumber || item.bookingNo || `TRIP-${String(item.id || '').slice(-4).toUpperCase() || '0001'}`),
      transactionId: item.transactionId || txnMap.get(item.id) || null,
    };
  });
};

export const attachTripReceiptNumber = async (item) => {
  if (!item) return item;
  const [withReceipt] = await attachTripReceiptNumbers([item]);
  return withReceipt;
};

const formatReceiptNo = (booking) => {
  if (booking?.receiptNumber) return booking.receiptNumber;
  if (booking?.bookingNo) return booking.bookingNo;
  const suffix = (booking?.id || '').slice(-4).toUpperCase() || '0001';
  return `TRIP-${suffix}`;
};

const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Generate an A4 PDF buffer with the SNP Trip Completed Receipt in the top half.
 */
export const generateTripReceiptPdfBuffer = (booking) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 20 });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = 595.28;
      const x = 20;
      const y = 22;
      const w = pageW - 40; // 555.28
      const h = 370; // Top half of A4

      const receiptNo = formatReceiptNo(booking);
      const amount = Math.round(Number(booking.finalAmount ?? booking.estimateAmount ?? booking.estimatedCost ?? 0));
      const completedAt = booking.completedAt || booking.updatedAt || booking.actualStartTime || booking.startDateTime;
      const customerName = booking.customer?.name || 'Customer';
      const customerPhone = booking.customer?.whatsappNumber || booking.customer?.phone || '';
      const driverName = booking.driver?.name || booking.lead?.name || 'Driver Partner';
      const driverPhone = booking.driver?.phone || booking.lead?.phone || '';
      const pickup = booking.pickupLocation || '—';
      const drop = booking.dropLocation || '—';
      const serviceType = booking.serviceType || 'Acting Driver';
      const duration = booking.duration || '—';
      const paymentMethodRaw = booking.paymentMethod || 'CASH';
      const isOnline = paymentMethodRaw === 'RAZORPAY' || paymentMethodRaw === 'ONLINE';
      const paymentMethod = isOnline ? 'Online (Razorpay)' : paymentMethodRaw;
      const paymentStatusLabel = isOnline || booking.paymentStatus === 'PAID' ? 'PAID' : (booking.paymentStatus || 'COMPLETED');
      const transactionId = booking.transactionId || booking.paymentId || '';

      // Outer border
      doc.roundedRect(x, y, w, h, 8).strokeColor('#d1d5db').lineWidth(1).stroke();

      // Biscuit Brown Header
      doc.save();
      doc.roundedRect(x, y, w, 64, 8).clip();
      doc.rect(x, y, w, 64).fill('#E6CCB2');
      doc.restore();
      doc.rect(x, y + 48, w, 16).fill('#E6CCB2');

      // Transparent MAKE CALL SNP Logo
      const logoPath = path.join(__dirname, '../../../frontend/public/makecallsnp-logo.png');
      let hasLogo = false;
      if (fs.existsSync(logoPath)) {
        try {
          doc.image(logoPath, x + 16, y + 12, { fit: [190, 34], align: 'left', valign: 'center' });
          hasLogo = true;
        } catch {
          // Ignore image errors
        }
      }

      if (!hasLogo) {
        doc.fillColor('#3B2614').font('Helvetica-Bold').fontSize(16).text('MAKE CALL SNP', x + 16, y + 16);
      }
      doc.fillColor('#6B4C35').font('Helvetica-Bold').fontSize(8).text('TRIP COMPLETED RECEIPT', x + 16, y + 48);

      doc.fillColor('#3B2614').font('Helvetica-Bold').fontSize(13).text(receiptNo, x, y + 17, {
        width: w - 16,
        align: 'right',
      });
      doc.fillColor('#5C3D24').font('Helvetica').fontSize(8.5).text(formatDateTime(completedAt), x, y + 36, {
        width: w - 16,
        align: 'right',
      });

      // Customer & Driver Row
      let cy = y + 80;
      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7.5).text('CUSTOMER', x + 16, cy);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10.5).text(customerName, x + 16, cy + 12);
      if (customerPhone) {
        doc.fillColor('#4b5563').font('Helvetica').fontSize(8.5).text(`Phone: ${customerPhone}`, x + 16, cy + 26);
      }

      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7.5).text('DRIVER PARTNER', x + 215, cy);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10.5).text(driverName, x + 215, cy + 12);
      if (driverPhone) {
        doc.fillColor('#4b5563').font('Helvetica').fontSize(8.5).text(`Phone: ${driverPhone}`, x + 215, cy + 26);
      }

      // Status Pill
      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7.5).text('TRIP STATUS', x, cy, {
        width: w - 16,
        align: 'right',
      });
      const badgeW = 68;
      const badgeX = x + w - 16 - badgeW;
      doc.roundedRect(badgeX, cy + 11, badgeW, 18, 9).fillAndStroke('#ecfdf5', '#a7f3d0');
      doc.fillColor('#047857').font('Helvetica-Bold').fontSize(8).text('COMPLETED', badgeX, cy + 16, {
        width: badgeW,
        align: 'center',
      });

      // Dashed divider
      cy = y + 126;
      doc.save().dash(4, { space: 3 }).moveTo(x + 16, cy).lineTo(x + w - 16, cy).strokeColor('#d1d5db').stroke().restore();

      // Table Header
      cy = y + 140;
      doc.rect(x + 16, cy, w - 32, 22).fill('#f3f4f6');
      doc.moveTo(x + 16, cy).lineTo(x + w - 16, cy).strokeColor('#e5e7eb').stroke();
      doc.moveTo(x + 16, cy + 22).lineTo(x + w - 16, cy + 22).strokeColor('#e5e7eb').stroke();

      doc.fillColor('#374151').font('Helvetica-Bold').fontSize(8).text('TRIP ROUTE & SERVICE', x + 24, cy + 7);
      doc.text('DURATION', x + 340, cy + 7);
      doc.text('FARE', x + 24, cy + 7, { width: w - 64, align: 'right' });

      // Table Row
      cy = y + 168;
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(9.5).text(`From: ${pickup}`, x + 24, cy, { width: 300 });
      doc.fillColor('#374151').font('Helvetica').fontSize(9).text(`To: ${drop}`, x + 24, cy + 16, { width: 300 });
      doc.fillColor('#6b7280').font('Helvetica').fontSize(8).text(`Service: ${serviceType}`, x + 24, cy + 34);

      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(9.5).text(duration, x + 340, cy + 8);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(`Rs. ${amount.toLocaleString('en-IN')}.00`, x + 24, cy + 8, {
        width: w - 64,
        align: 'right',
      });

      doc.moveTo(x + 16, cy + 54).lineTo(x + w - 16, cy + 54).strokeColor('#e5e7eb').stroke();

      // Single Unified Payment & Totals Card
      const boxW = 210;
      const boxX = x + w - 16 - boxW;
      const boxY = y + 236;
      const boxH = 66;
      doc.roundedRect(x + 16, boxY, w - 32, boxH, 6).fillAndStroke('#f9fafb', '#e5e7eb');
      doc.moveTo(boxX - 8, boxY + 10).lineTo(boxX - 8, boxY + boxH - 10).strokeColor('#e5e7eb').stroke();

      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7).text('PAYMENT DETAILS', x + 26, boxY + 9);
      doc.fillColor('#374151').font('Helvetica').fontSize(8).text('Payment Method:', x + 26, boxY + 23);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(8).text(paymentMethod, x + 100, boxY + 23);
      if (isOnline) {
        doc.fillColor('#374151').font('Helvetica').fontSize(8).text('Payment Status:', x + 26, boxY + 37);
        doc.fillColor('#047857').font('Helvetica-Bold').fontSize(8).text(paymentStatusLabel, x + 100, boxY + 37);
        if (transactionId) {
          doc.fillColor('#374151').font('Helvetica').fontSize(7.5).text('Transaction ID:', x + 26, boxY + 51);
          doc.fillColor('#111827').font('Helvetica-Bold').fontSize(7.5).text(transactionId, x + 100, boxY + 51);
        }
      }

      doc.fillColor('#4b5563').font('Helvetica').fontSize(8.5).text('Trip Fare', boxX + 12, boxY + 11);
      doc.text(`Rs. ${amount.toLocaleString('en-IN')}.00`, boxX + 12, boxY + 11, { width: boxW - 24, align: 'right' });

      doc.moveTo(boxX + 12, boxY + 27).lineTo(boxX + boxW - 12, boxY + 27).strokeColor('#d1d5db').stroke();

      doc.fillColor('#047857').font('Helvetica-Bold').fontSize(10.5).text('Total Paid', boxX + 12, boxY + 36);
      doc.text(`Rs. ${amount.toLocaleString('en-IN')}.00`, boxX + 12, boxY + 36, { width: boxW - 24, align: 'right' });

      // Footer
      const footerY = y + h - 24;
      doc.moveTo(x + 16, footerY - 10).lineTo(x + w - 16, footerY - 10).strokeColor('#e5e7eb').stroke();
      doc.fillColor('#6b7280').font('Helvetica').fontSize(7.5).text(
        'Computer-generated receipt. No physical signature required.',
        x + 16,
        footerY
      );
      doc.text('Thank you for driving with SNP!', x + 16, footerY, { width: w - 32, align: 'right' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

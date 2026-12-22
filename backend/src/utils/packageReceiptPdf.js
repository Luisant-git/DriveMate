import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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
 * Generate an A4 PDF buffer with the SNP Package Payment Receipt in the top half.
 */
export const generatePackageReceiptPdfBuffer = (sub) =>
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
      const w = pageW - 40;
      const h = 370;

      const billNo = sub.billNumber || `REC-${String(sub.id || '').slice(-4).toUpperCase() || '0001'}`;
      const totalAmount = Number(sub.amount ?? sub.plan?.price ?? 0);
      const paidAmount = Number(sub.paidAmount ?? totalAmount);
      const remainingAmount = Number(sub.remainingAmount ?? Math.max(0, totalAmount - paidAmount));
      const isPaid = sub.paymentStatus === 'PAID' || remainingAmount <= 0;
      const statusLabel = isPaid ? 'PAID' : sub.paymentStatus === 'OVERDUE' ? 'OVERDUE' : 'PARTIAL PAID';

      const driverName = sub.driver?.name || 'Driver Partner';
      const driverPhone = sub.driver?.phone || '';
      const planName = sub.plan?.name || 'Driver Package';
      const category = sub.plan?.category || 'Standard';
      const duration = sub.plan?.duration || 0;
      const maxDuties = sub.maxDuties || sub.plan?.maxDuties || 0;
      const paymentMethodRaw = sub.paymentMethod || 'CASH';
      const isOnline = paymentMethodRaw === 'RAZORPAY' || paymentMethodRaw === 'ONLINE';
      const paymentMethod = isOnline ? 'Online (Razorpay)' : paymentMethodRaw;
      const transactionId = sub.transactionId || sub.paymentId || '';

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
      doc.fillColor('#6B4C35').font('Helvetica-Bold').fontSize(8).text('OFFICIAL PAYMENT RECEIPT', x + 16, y + 48);

      doc.fillColor('#3B2614').font('Helvetica-Bold').fontSize(13).text(billNo, x, y + 17, {
        width: w - 16,
        align: 'right',
      });
      doc.fillColor('#5C3D24').font('Helvetica').fontSize(8.5).text(formatDateTime(sub.startDate), x, y + 36, {
        width: w - 16,
        align: 'right',
      });

      // Driver & Status Row
      let cy = y + 80;
      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7.5).text('RECEIVED FROM (DRIVER PARTNER)', x + 16, cy);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10.5).text(driverName, x + 16, cy + 12);
      if (driverPhone) {
        doc.fillColor('#4b5563').font('Helvetica').fontSize(8.5).text(`Phone: ${driverPhone}`, x + 16, cy + 26);
      }

      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7.5).text('PAYMENT STATUS', x, cy, {
        width: w - 16,
        align: 'right',
      });
      const badgeW = isPaid ? 52 : 76;
      const badgeX = x + w - 16 - badgeW;
      const pillBg = isPaid ? '#ecfdf5' : '#fffbeb';
      const pillBorder = isPaid ? '#a7f3d0' : '#fde68a';
      const pillText = isPaid ? '#047857' : '#b45309';
      doc.roundedRect(badgeX, cy + 11, badgeW, 18, 9).fillAndStroke(pillBg, pillBorder);
      doc.fillColor(pillText).font('Helvetica-Bold').fontSize(8).text(statusLabel, badgeX, cy + 16, {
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

      doc.fillColor('#374151').font('Helvetica-Bold').fontSize(8).text('PACKAGE DESCRIPTION', x + 24, cy + 7);
      doc.text('VALIDITY', x + 310, cy + 7);
      doc.text('AMOUNT', x + 24, cy + 7, { width: w - 64, align: 'right' });

      // Table Row
      cy = y + 168;
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10).text(`${planName} (${category})`, x + 24, cy, { width: 270 });
      const meta = [];
      if (duration > 0) meta.push(`Duration: ${duration} days`);
      if (maxDuties > 0) meta.push(`Duties Included: ${maxDuties}`);
      doc.fillColor('#6b7280').font('Helvetica').fontSize(8).text(meta.join(' · ') || 'Driver Subscription Package', x + 24, cy + 16);

      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(8.5).text(`${formatDate(sub.startDate)} to ${formatDate(sub.endDate)}`, x + 310, cy + 4);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text(`Rs. ${totalAmount.toLocaleString('en-IN')}.00`, x + 24, cy + 4, {
        width: w - 64,
        align: 'right',
      });

      doc.moveTo(x + 16, cy + 40).lineTo(x + w - 16, cy + 40).strokeColor('#e5e7eb').stroke();

      // Single Unified Payment & Totals Card
      const boxW = 220;
      const boxH = remainingAmount > 0 ? 78 : 66;
      const boxX = x + w - 16 - boxW;
      const boxY = y + 224;
      doc.roundedRect(x + 16, boxY, w - 32, boxH, 6).fillAndStroke('#f9fafb', '#e5e7eb');
      doc.moveTo(boxX - 8, boxY + 10).lineTo(boxX - 8, boxY + boxH - 10).strokeColor('#e5e7eb').stroke();

      doc.fillColor('#6b7280').font('Helvetica-Bold').fontSize(7).text('PAYMENT DETAILS', x + 26, boxY + 9);
      doc.fillColor('#374151').font('Helvetica').fontSize(8).text('Payment Method:', x + 26, boxY + 23);
      doc.fillColor('#111827').font('Helvetica-Bold').fontSize(8).text(paymentMethod, x + 100, boxY + 23);
      doc.fillColor('#374151').font('Helvetica').fontSize(8).text('Payment Status:', x + 26, boxY + 37);
      doc.fillColor(isPaid ? '#047857' : '#b45309').font('Helvetica-Bold').fontSize(8).text(statusLabel, x + 100, boxY + 37);
      if (isOnline && transactionId) {
        doc.fillColor('#374151').font('Helvetica').fontSize(7.5).text('Transaction ID:', x + 26, boxY + 51);
        doc.fillColor('#111827').font('Helvetica-Bold').fontSize(7.5).text(transactionId, x + 100, boxY + 51);
      }

      doc.fillColor('#4b5563').font('Helvetica').fontSize(8.5).text('Package Total', boxX + 12, boxY + 11);
      doc.text(`Rs. ${totalAmount.toLocaleString('en-IN')}.00`, boxX + 12, boxY + 11, { width: boxW - 24, align: 'right' });

      doc.moveTo(boxX + 12, boxY + 27).lineTo(boxX + boxW - 12, boxY + 27).strokeColor('#d1d5db').stroke();

      doc.fillColor('#047857').font('Helvetica-Bold').fontSize(10.5).text('Amount Paid', boxX + 12, boxY + 36);
      doc.text(`Rs. ${paidAmount.toLocaleString('en-IN')}.00`, boxX + 12, boxY + 36, { width: boxW - 24, align: 'right' });

      if (remainingAmount > 0) {
        doc.fillColor('#b45309').font('Helvetica-Bold').fontSize(8.5).text(
          `Balance Due${sub.paymentDueDate ? ` (${formatDate(sub.paymentDueDate)})` : ''}`,
          boxX + 12,
          boxY + 57
        );
        doc.text(`Rs. ${remainingAmount.toLocaleString('en-IN')}.00`, boxX + 12, boxY + 57, { width: boxW - 24, align: 'right' });
      }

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

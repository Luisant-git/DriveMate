import React, { useState } from 'react';

interface PackageBillModalProps {
  bill: any | null;
  driverName?: string;
  driverPhone?: string;
  onClose: () => void;
}

const formatBillNumber = (bill: any): string => {
  if (bill?.billNumber) return bill.billNumber;
  const suffix = (bill?.id || '').slice(-4).toUpperCase() || '0001';
  return `REC-${suffix}`;
};

const formatDate = (value?: string | null): string => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (value?: string | null): string => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

// Build a valid A4 portrait PDF (595.28 x 841.89 pt) with the receipt placed in the top half
const buildA4HalfPagePdfBlob = (
  jpegBytes: Uint8Array,
  imgWidthPx: number,
  imgHeightPx: number
): Blob => {
  const encoder = new TextEncoder();
  const a4Width = 595.28;
  const a4Height = 841.89;
  const marginX = 20;
  const marginTop = 22;
  const drawW = a4Width - marginX * 2;
  const drawH = (imgHeightPx / imgWidthPx) * drawW;
  const drawY = a4Height - marginTop - drawH;

  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${marginX.toFixed(2)} ${drawY.toFixed(2)} cm\n/Im1 Do\nQ\n`;

  const chunks: Uint8Array[] = [];
  let offset = 0;
  const offsets: number[] = [0];

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = offset;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = offset;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${a4Width} ${a4Height}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets[4] = offset;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  offsets[5] = offset;
  const contentBytes = encoder.encode(contentStream);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = offset;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
};

export const PackageBillModal: React.FC<PackageBillModalProps> = ({
  bill,
  driverName,
  driverPhone,
  onClose,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!bill) return null;

  const billNo = formatBillNumber(bill);
  const totalAmount = Number(bill.amount ?? bill.plan?.price ?? 0);
  const paidAmount = Number(bill.paidAmount ?? totalAmount);
  const remainingAmount = Number(bill.remainingAmount ?? Math.max(0, totalAmount - paidAmount));
  const isPaid = bill.paymentStatus === 'PAID' || remainingAmount <= 0;
  const isOverdue = bill.paymentStatus === 'OVERDUE';

  const statusBadge = isPaid
    ? { label: 'PAID', classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' }
    : isOverdue
    ? { label: 'OVERDUE', classes: 'bg-red-500/20 text-red-300 border-red-400/40' }
    : { label: 'PARTIAL PAID', classes: 'bg-amber-500/20 text-amber-300 border-amber-400/40' };

  const recipientName = bill.driver?.name || driverName || 'Driver Partner';
  const recipientPhone = bill.driver?.phone || driverPhone || '';
  const planName = bill.plan?.name || 'Driver Package';
  const category = bill.plan?.category || 'Standard';
  const duration = bill.plan?.duration || 0;
  const maxDuties = bill.maxDuties || bill.plan?.maxDuties || 0;
  const paymentMethodRaw = bill.paymentMethod || 'CASH';
  const isOnline = paymentMethodRaw === 'RAZORPAY' || paymentMethodRaw === 'ONLINE';
  const paymentMethod = isOnline ? 'Online (Razorpay)' : paymentMethodRaw;
  const transactionId = bill.transactionId || bill.paymentId || '';

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const scale = 2;
      const width = 820;
      const height = 540;

      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(scale, scale);

      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Outer border
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 10, 10, width - 20, height - 20, 12);
      ctx.stroke();

      // Navy Header
      ctx.save();
      drawRoundedRect(ctx, 10, 10, width - 20, 96, 12);
      ctx.clip();
      ctx.fillStyle = '#0B192C';
      ctx.fillRect(10, 10, width - 20, 96);
      ctx.restore();
      ctx.fillStyle = '#0B192C';
      ctx.fillRect(10, 82, width - 20, 24);

      // Optional SNP Logo (wide car logo — preserve aspect ratio)
      let titleX = 32;
      try {
        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        await new Promise<void>((resolve) => {
          logo.onload = () => resolve();
          logo.onerror = () => resolve();
          logo.src = `${window.location.origin}/snp-receipt-logo.png`;
        });
        if (logo.complete && logo.naturalWidth > 0) {
          const boxW = 104;
          const boxH = 44;
          const ratio = Math.min(boxW / logo.naturalWidth, boxH / logo.naturalHeight);
          const drawW = logo.naturalWidth * ratio;
          const drawH = logo.naturalHeight * ratio;
          ctx.drawImage(
            logo,
            32,
            34 + (boxH - drawH) / 2,
            drawW,
            drawH
          );
          titleX = 32 + drawW + 14;
        }
      } catch {
        // Ignore logo load failure
      }

      // Brand Title
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('SNP', titleX, 54);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('OFFICIAL PAYMENT RECEIPT', titleX, 74);

      // Receipt No & Date (top right)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 19px Consolas, monospace';
      ctx.fillText(billNo, width - 32, 54);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(formatDateTime(bill.startDate), width - 32, 74);
      ctx.textAlign = 'left';

      // Received From & Status Row
      let y = 134;
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('RECEIVED FROM (DRIVER PARTNER)', 34, y);

      ctx.fillStyle = '#111827';
      ctx.font = '700 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText(recipientName, 34, y + 22);

      if (recipientPhone) {
        ctx.fillStyle = '#4b5563';
        ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText(`Phone: ${recipientPhone}`, 34, y + 40);
      }

      // Status Pill (Right)
      const pillBg = isPaid ? '#ecfdf5' : isOverdue ? '#fef2f2' : '#fffbeb';
      const pillBorder = isPaid ? '#a7f3d0' : isOverdue ? '#fecaca' : '#fde68a';
      const pillText = isPaid ? '#047857' : isOverdue ? '#b91c1c' : '#b45309';

      ctx.textAlign = 'right';
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PAYMENT STATUS', width - 34, y);

      const badgeW = isPaid ? 72 : 108;
      ctx.fillStyle = pillBg;
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, width - 34 - badgeW, y + 8, badgeW, 24, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pillText;
      ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(statusBadge.label, width - 34 - badgeW / 2, y + 24);

      ctx.textAlign = 'left';

      // Dashed divider
      y = 198;
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(width - 34, y);
      ctx.stroke();
      ctx.restore();

      // Table Header
      y = 216;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(34, y, width - 68, 32);
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(width - 34, y);
      ctx.moveTo(34, y + 32);
      ctx.lineTo(width - 34, y + 32);
      ctx.stroke();

      ctx.fillStyle = '#374151';
      ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PACKAGE DESCRIPTION', 46, y + 20);
      ctx.fillText('VALIDITY', 450, y + 20);
      ctx.textAlign = 'right';
      ctx.fillText('AMOUNT', width - 46, y + 20);
      ctx.textAlign = 'left';

      // Table Row
      y = 248;
      ctx.fillStyle = '#111827';
      ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`${planName} (${category})`, 46, y + 24);

      const metaParts: string[] = [];
      if (duration > 0) metaParts.push(`Duration: ${duration} days`);
      if (maxDuties > 0) metaParts.push(`Duties Included: ${maxDuties}`);
      ctx.fillStyle = '#6b7280';
      ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(metaParts.join(' · ') || 'Driver Subscription Package', 46, y + 44);

      ctx.fillStyle = '#111827';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`${formatDate(bill.startDate)} to ${formatDate(bill.endDate)}`, 450, y + 28);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#111827';
      ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(
        `₹${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        width - 46,
        y + 28
      );
      ctx.textAlign = 'left';

      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(34, y + 62);
      ctx.lineTo(width - 34, y + 62);
      ctx.stroke();

      // Single Unified Payment & Totals Card
      y = 330;
      const cardX = 34;
      const cardW = width - 68;
      const boxH = remainingAmount > 0 ? 112 : 96;
      const boxW = 310;
      const boxX = width - 34 - boxW;

      ctx.fillStyle = '#f9fafb';
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, cardX, y, cardW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      // Subtle vertical divider inside the single card
      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(boxX - 10, y + 14);
      ctx.lineTo(boxX - 10, y + boxH - 14);
      ctx.stroke();

      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PAYMENT DETAILS', 50, y + 22);

      ctx.fillStyle = '#374151';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Payment Method:', 50, y + 43);
      ctx.fillStyle = '#111827';
      ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(paymentMethod, 156, y + 43);

      ctx.fillStyle = '#374151';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Payment Status:', 50, y + 63);
      ctx.fillStyle = isPaid ? '#047857' : '#b45309';
      ctx.font = '800 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(statusBadge.label, 156, y + 63);

      if (isOnline && transactionId) {
        ctx.fillStyle = '#374151';
        ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
        ctx.fillText('Transaction ID:', 50, y + 83);
        ctx.fillStyle = '#111827';
        ctx.font = '700 11px Consolas, monospace';
        ctx.fillText(transactionId, 156, y + 83);
      }

      ctx.fillStyle = '#4b5563';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Package Total', boxX + 16, y + 26);
      ctx.textAlign = 'right';
      ctx.fillText(
        `₹${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        boxX + boxW - 16,
        y + 26
      );

      ctx.strokeStyle = '#d1d5db';
      ctx.beginPath();
      ctx.moveTo(boxX + 16, y + 38);
      ctx.lineTo(boxX + boxW - 16, y + 38);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#047857';
      ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Amount Paid', boxX + 16, y + 64);
      ctx.textAlign = 'right';
      ctx.fillText(
        `₹${paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        boxX + boxW - 16,
        y + 64
      );

      if (remainingAmount > 0) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#b45309';
        ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
        const dueLabel = bill.paymentDueDate ? `Balance Due (${formatDate(bill.paymentDueDate)})` : 'Balance Due';
        ctx.fillText(dueLabel, boxX + 16, y + 94);
        ctx.textAlign = 'right';
        ctx.fillText(
          `₹${remainingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          boxX + boxW - 16,
          y + 94
        );
      }
      ctx.textAlign = 'left';

      // Footer
      const footerY = height - 34;
      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(34, footerY - 20);
      ctx.lineTo(width - 34, footerY - 20);
      ctx.stroke();

      ctx.fillStyle = '#6b7280';
      ctx.font = '500 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Computer-generated receipt. No physical signature required.', 34, footerY);
      ctx.textAlign = 'right';
      ctx.fillText('Thank you for driving with SNP!', width - 34, footerY);

      // Encode canvas as JPEG and wrap into an A4 half-page PDF
      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
      );
      if (!jpegBlob) return;

      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBlob = buildA4HalfPagePdfBlob(jpegBytes, canvas.width, canvas.height);

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${billNo}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="drivemate-package-bill"
        className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Navy Receipt Header */}
        <div className="bg-[#0B192C] text-white px-5 py-5 relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/snp-receipt-logo.png"
                alt="SNP"
                className="h-8 w-auto object-contain flex-shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300">
                  SNP · Package Receipt
                </p>
                <h2 className="text-lg font-black tracking-tight mt-0.5 truncate">{planName}</h2>
              </div>
            </div>
            <span
              className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${statusBadge.classes}`}
            >
              {statusBadge.label}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Amount Paid</p>
              <p className="text-3xl font-black leading-none mt-1">
                ₹{paidAmount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Bill No.</p>
              <p className="text-xs font-mono font-bold text-gray-200 mt-0.5">{billNo}</p>
            </div>
          </div>
        </div>

        {/* Perforated Receipt Divider */}
        <div className="relative flex items-center bg-white">
          <div className="w-4 h-4 -ml-2 rounded-full bg-black/60" />
          <div className="flex-1 border-t-2 border-dashed border-gray-200 mx-1" />
          <div className="w-4 h-4 -mr-2 rounded-full bg-black/60" />
        </div>

        {/* Receipt Body */}
        <div className="p-5 space-y-4">
          {/* Driver & Date */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Billed To
              </p>
              <p className="font-bold text-gray-900 mt-0.5 truncate">{recipientName}</p>
              {recipientPhone && <p className="text-gray-500 mt-0.5">{recipientPhone}</p>}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Issued On
              </p>
              <p className="font-bold text-gray-900 mt-0.5">{formatDateTime(bill.startDate)}</p>
              <p className="text-gray-500 mt-0.5">
                Via <span className="font-bold text-gray-700">{paymentMethod}</span>
              </p>
              {transactionId && (
                <p className="text-[10px] font-mono text-gray-600 mt-0.5 truncate">
                  Txn: {transactionId}
                </p>
              )}
            </div>
          </div>

          {/* Package Details */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Category</span>
              <span className="font-bold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                {category}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Validity</span>
              <span className="font-bold text-gray-900">
                {formatDate(bill.startDate)} → {formatDate(bill.endDate)}
              </span>
            </div>
            {duration > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Duration</span>
                <span className="font-bold text-gray-900">{duration} days</span>
              </div>
            )}
            {maxDuties > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Duties Included</span>
                <span className="font-bold text-gray-900">{maxDuties} duties</span>
              </div>
            )}
          </div>

          {/* Amount Breakdown */}
          <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-gray-600">
              <span>Package Price</span>
              <span className="font-semibold">₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between text-gray-900 font-bold text-sm">
              <span>Paid Amount</span>
              <span className="text-emerald-700">₹{paidAmount.toLocaleString('en-IN')}</span>
            </div>
            {remainingAmount > 0 && (
              <div className="flex items-center justify-between text-orange-700 font-bold pt-1 border-t border-dashed border-orange-200">
                <span>
                  Balance Due
                  {bill.paymentDueDate ? ` (by ${formatDate(bill.paymentDueDate)})` : ''}
                </span>
                <span>₹{remainingAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownload}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B192C] hover:bg-[#142a47] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              {isDownloading ? 'Downloading...' : 'Download'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PackageBillModal;

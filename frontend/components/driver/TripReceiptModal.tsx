import React, { useState } from 'react';

interface TripReceiptModalProps {
  trip: any | null;
  driverName?: string;
  driverPhone?: string;
  customerName?: string;
  customerPhone?: string;
  hideDriverPayout?: boolean;
  onClose: () => void;
}

const formatTripReceiptNo = (trip: any): string => {
  if (trip?.receiptNumber) return trip.receiptNumber;
  if (trip?.bookingNo) return trip.bookingNo;
  const suffix = (trip?.id || '').slice(-4).toUpperCase() || '0001';
  return `TRIP-${suffix}`;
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

export const TripReceiptModal: React.FC<TripReceiptModalProps> = ({
  trip,
  driverName,
  driverPhone,
  customerName: customerNameProp,
  customerPhone: customerPhoneProp,
  hideDriverPayout = false,
  onClose,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!trip) return null;

  const receiptNo = formatTripReceiptNo(trip);
  const finalAmount = Number(trip.finalAmount ?? trip.estimateAmount ?? trip.estimatedCost ?? 0);
  const driverPayout = Number(trip.driverPayout ?? 0);
  const excessAmount = Number(trip.excessAmount ?? trip.adminCommission ?? 0);

  const customerName = trip.customer?.name || customerNameProp || 'Customer';
  const customerPhone = trip.customer?.whatsappNumber || trip.customer?.phone || customerPhoneProp || '';
  const drvName = trip.driver?.name || driverName || 'Driver Partner';
  const drvPhone = trip.driver?.phone || driverPhone || '';
  const completedStamp = trip.completedAt || trip.updatedAt || trip.actualStartTime || trip.startDateTime || trip.startDate || trip.createdAt;
  const serviceType = trip.serviceType || 'Acting Driver';
  const duration = trip.duration || '—';
  const pickup = trip.pickupLocation || '—';
  const drop = trip.dropLocation || '—';
  const paymentMethodRaw = trip.paymentMethod || 'CASH';
  const isOnline = paymentMethodRaw === 'RAZORPAY' || paymentMethodRaw === 'ONLINE';
  const paymentMethod = isOnline ? 'Online (Razorpay)' : paymentMethodRaw;
  const isCompletedTrip = trip.status === 'COMPLETED';
  const badgeStatusLabel = isCompletedTrip ? 'COMPLETED' : (isOnline || trip.paymentStatus === 'PAID' ? 'PAID' : (trip.status || 'CONFIRMED'));
  const paymentStatusLabel = isOnline || trip.paymentStatus === 'PAID' ? 'PAID' : (trip.paymentStatus || 'COMPLETED');
  const transactionId = trip.transactionId || trip.paymentId || '';

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const scale = 2;
      const width = 820;
      const height = 560;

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

      // Transparent SNP Logo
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
          ctx.drawImage(logo, 32, 34 + (boxH - drawH) / 2, drawW, drawH);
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
      ctx.fillText('TRIP COMPLETED RECEIPT', titleX, 74);

      // Receipt No & Date
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 19px Consolas, monospace';
      ctx.fillText(receiptNo, width - 32, 54);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(formatDateTime(completedStamp), width - 32, 74);
      ctx.textAlign = 'left';

      // Customer & Driver Row
      let y = 134;
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('CUSTOMER', 34, y);
      ctx.fillStyle = '#111827';
      ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(customerName, 34, y + 20);
      if (customerPhone) {
        ctx.fillStyle = '#4b5563';
        ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText(`Phone: ${customerPhone}`, 34, y + 38);
      }

      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('DRIVER PARTNER', 320, y);
      ctx.fillStyle = '#111827';
      ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(drvName, 320, y + 20);
      if (drvPhone) {
        ctx.fillStyle = '#4b5563';
        ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText(`Phone: ${drvPhone}`, 320, y + 38);
      }

      // Status Pill
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('TRIP STATUS', width - 34, y);
      const badgeW = 96;
      ctx.fillStyle = '#ecfdf5';
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, width - 34 - badgeW, y + 8, badgeW, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#047857';
      ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeStatusLabel, width - 34 - badgeW / 2, y + 24);
      ctx.textAlign = 'left';

      // Dashed divider
      y = 194;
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
      y = 212;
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
      ctx.fillText('TRIP ROUTE & SERVICE', 46, y + 20);
      ctx.fillText('DURATION', 500, y + 20);
      ctx.textAlign = 'right';
      ctx.fillText('FARE', width - 46, y + 20);
      ctx.textAlign = 'left';

      // Table Row
      y = 244;
      ctx.fillStyle = '#111827';
      ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`From: ${pickup.slice(0, 58)}${pickup.length > 58 ? '...' : ''}`, 46, y + 24);
      ctx.fillStyle = '#374151';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`To: ${drop.slice(0, 60)}${drop.length > 60 ? '...' : ''}`, 46, y + 44);
      ctx.fillStyle = '#6b7280';
      ctx.font = '500 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`Service: ${serviceType}`, 46, y + 64);

      ctx.fillStyle = '#111827';
      ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
      ctx.fillText(duration, 500, y + 32);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#111827';
      ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
      ctx.fillText(
        `₹${finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        width - 46,
        y + 32
      );
      ctx.textAlign = 'left';

      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(34, y + 80);
      ctx.lineTo(width - 34, y + 80);
      ctx.stroke();

      // Single Unified Payment & Totals Card
      y = 346;
      const cardX = 34;
      const cardW = width - 68;
      const boxH = 96;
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

      if (isOnline) {
        ctx.fillStyle = '#374151';
        ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText('Payment Status:', 50, y + 63);
        ctx.fillStyle = '#047857';
        ctx.font = '800 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText(paymentStatusLabel, 156, y + 63);

        if (transactionId) {
          ctx.fillStyle = '#374151';
          ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
          ctx.fillText('Transaction ID:', 50, y + 83);
          ctx.fillStyle = '#111827';
          ctx.font = '700 11px Consolas, monospace';
          ctx.fillText(transactionId, 156, y + 83);
        }
      }

      ctx.fillStyle = '#4b5563';
      ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Trip Fare', boxX + 16, y + 26);
      ctx.textAlign = 'right';
      ctx.fillText(
        `₹${finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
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
      ctx.fillText('Total Paid', boxX + 16, y + 64);
      ctx.textAlign = 'right';
      ctx.fillText(
        `₹${finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        boxX + boxW - 16,
        y + 64
      );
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

      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.96)
      );
      if (!jpegBlob) return;

      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBlob = buildA4HalfPagePdfBlob(jpegBytes, canvas.width, canvas.height);

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${receiptNo}.pdf`;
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
                  SNP · Trip Receipt
                </p>
                <h2 className="text-lg font-black tracking-tight mt-0.5 truncate">{serviceType}</h2>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-400/40 flex-shrink-0">
              {badgeStatusLabel}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Total Fare</p>
              <p className="text-3xl font-black leading-none mt-1">
                ₹{Math.round(finalAmount).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Receipt No.</p>
              <p className="text-xs font-mono font-bold text-gray-200 mt-0.5">{receiptNo}</p>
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
          {/* Customer & Driver */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Customer
              </p>
              <p className="font-bold text-gray-900 mt-0.5 truncate">{customerName}</p>
              {customerPhone && <p className="text-gray-500 mt-0.5">{customerPhone}</p>}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Driver
              </p>
              <p className="font-bold text-gray-900 mt-0.5 truncate">{drvName}</p>
              {drvPhone && <p className="text-gray-500 mt-0.5">{drvPhone}</p>}
            </div>
          </div>

          {/* Route & Duration */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">From</span>
              <span className="font-semibold text-gray-900 leading-snug">{pickup}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">To</span>
              <span className="font-semibold text-gray-900 leading-snug">{drop}</span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-gray-200">
              <span className="text-gray-500">Completed On</span>
              <span className="font-bold text-gray-900">{formatDateTime(completedStamp)}</span>
            </div>
            {duration !== '—' && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Duration</span>
                <span className="font-bold text-gray-900">{duration}</span>
              </div>
            )}
          </div>

          {/* Fare Breakdown */}
          <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-gray-900 font-bold text-sm">
              <span>Total Trip Fare</span>
              <span className="text-emerald-700">₹{Math.round(finalAmount).toLocaleString('en-IN')}</span>
            </div>
            {!hideDriverPayout && (driverPayout > 0 || excessAmount > 0) && (
              <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-dashed border-gray-200">
                <span>Your Payout: <strong className="text-emerald-700">₹{Math.round(driverPayout)}</strong></span>
                <span>Excess: <strong className="text-orange-600">₹{Math.round(excessAmount)}</strong></span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-1 flex gap-2.5">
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

export default TripReceiptModal;

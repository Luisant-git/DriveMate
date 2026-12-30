import React, { useState } from 'react';

export interface PlatformChargePaymentEntry {
  receiptNo: string;
  orderId: string;
  paymentId: string | null;
  notes?: string | null;
  amount: number;
  mode: string;
  paidAt: string;
}

export interface DriverPlatformChargeRecord {
  id?: string;
  driverId: string;
  driverName?: string;
  driverPhone?: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'PENDING' | string;
  paymentMode?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  receiptNo?: string | null;
  paymentHistory?: PlatformChargePaymentEntry[];
  createdAt?: string;
  updatedAt?: string;
}

interface PlatformChargeReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  charge: DriverPlatformChargeRecord | null;
}

const formatDateTime = (d?: string | null) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatRs = (val: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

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

// Build a valid Half-A4 PDF (595.28 x 420.95 pt) sized tightly to the receipt
const buildA4HalfPagePdfBlob = (
  jpegBytes: Uint8Array,
  imgWidthPx: number,
  imgHeightPx: number
): Blob => {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLength += b.length;
  };

  const pageW = 595.28;
  const pageH = 420.95;
  const marginX = 28;
  const marginTop = 24;
  const maxDrawW = pageW - marginX * 2;
  const maxDrawH = pageH - marginTop * 2;

  const imgRatio = imgWidthPx / imgHeightPx;
  let drawW = maxDrawW;
  let drawH = drawW / imgRatio;
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = drawH * imgRatio;
  }
  const drawX = (pageW - drawW) / 2;
  const drawY = (pageH - drawH) / 2;

  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const offsets: number[] = [0];

  offsets.push(byteLength);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteLength);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteLength);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets.push(byteLength);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  offsets.push(byteLength);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('\nendstream\nendobj\n');

  const xrefOffset = byteLength;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(chunks, { type: 'application/pdf' });
};

const PlatformChargeReceiptModal: React.FC<PlatformChargeReceiptModalProps> = ({
  isOpen,
  onClose,
  charge,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen || !charge) return null;

  const history = Array.isArray(charge.paymentHistory) ? charge.paymentHistory : [];
  const totalAmount = Number(charge.totalAmount || 0);
  const paidAmount = Number(charge.paidAmount || 0);
  const remainingAmount = Number(charge.remainingAmount || 0);
  const isPaid = charge.paymentStatus === 'PAID' || remainingAmount <= 0;

  const statusBadge = isPaid
    ? { label: 'PAID', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    : { label: 'PENDING', classes: 'bg-red-50 text-red-700 border-red-200' };

  const handleDownload = async (singleEntry?: PlatformChargePaymentEntry, entryIndex?: number) => {
    setIsDownloading(true);
    try {
      const isSingleReceipt = Boolean(singleEntry);

      // Compute running totals for individual payment receipt (1st pay: 200 -> rem 800; 2nd pay: prev 200 + now 200 -> rem 600)
      const previousPaid =
        isSingleReceipt && typeof entryIndex === 'number'
          ? history.slice(0, entryIndex).reduce((sum, item) => sum + Number(item.amount || 0), 0)
          : 0;
      const currentPaid = isSingleReceipt ? Number(singleEntry!.amount || 0) : paidAmount;
      const cumulativePaid = isSingleReceipt ? previousPaid + currentPaid : paidAmount;
      const remainingAfter = isSingleReceipt
        ? Math.max(0, Number((totalAmount - cumulativePaid).toFixed(2)))
        : remainingAmount;

      const receiptIsFull = remainingAfter <= 0;
      const badgeLabel = receiptIsFull ? 'PAID' : 'PENDING';
      const pillBg = receiptIsFull ? '#ecfdf5' : '#fef2f2';
      const pillBorder = receiptIsFull ? '#a7f3d0' : '#fecaca';
      const pillText = receiptIsFull ? '#047857' : '#b91c1c';

      const width = 760;
      const height = 356;
      const scale = 2;

      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.scale(scale, scale);

      // White card background + outer border
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 10, 10, width - 20, height - 20, 12);
      ctx.stroke();

      // Warm Beige Header (#E6CCB2) matching PackageBillModal
      ctx.save();
      drawRoundedRect(ctx, 10, 10, width - 20, 96, 12);
      ctx.clip();
      ctx.fillStyle = '#E6CCB2';
      ctx.fillRect(10, 10, width - 20, 96);
      ctx.restore();
      ctx.fillStyle = '#E6CCB2';
      ctx.fillRect(10, 82, width - 20, 24);

      // SNP Logo
      try {
        const logo = new Image();
        logo.crossOrigin = 'anonymous';
        await new Promise<void>((resolve) => {
          logo.onload = () => resolve();
          logo.onerror = () => resolve();
          logo.src = `${window.location.origin}/snp-logo-2.png`;
        });
        if (logo.complete && logo.naturalWidth > 0) {
          const boxW = 250;
          const boxH = 46;
          const ratio = Math.min(boxW / logo.naturalWidth, boxH / logo.naturalHeight);
          const drawW = logo.naturalWidth * ratio;
          const drawH = logo.naturalHeight * ratio;
          ctx.drawImage(logo, 32, 26 + (boxH - drawH) / 2, drawW, drawH);
        }
      } catch {
        // Ignore logo load failure
      }

      ctx.fillStyle = '#6B4C35';
      ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('OFFICIAL PAYMENT RECEIPT', 34, 88);

      const receiptNo =
        singleEntry?.receiptNo ||
        charge.receiptNo ||
        `PC-${String(charge.driverId).slice(-6).toUpperCase()}`;
      const issuedDate = singleEntry?.paidAt || charge.updatedAt;

      ctx.textAlign = 'right';
      ctx.fillStyle = '#3B2614';
      ctx.font = '800 19px Consolas, monospace';
      ctx.fillText(receiptNo, width - 32, 54);
      ctx.fillStyle = '#5C3D24';
      ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(formatDateTime(issuedDate), width - 32, 74);
      ctx.textAlign = 'left';

      // Received From Row + Paid Badge on Right
      let y = 132;
      ctx.fillStyle = '#6b7280';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('RECEIVED FROM (DRIVER PARTNER)', 34, y);

      ctx.fillStyle = '#111827';
      ctx.font = '700 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText(charge.driverName || 'Driver Partner', 34, y + 22);

      if (charge.driverPhone) {
        ctx.fillStyle = '#4b5563';
        ctx.font = '500 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText(`Phone: ${charge.driverPhone}`, 34, y + 40);
      }

      ctx.fillStyle = pillBg;
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, width - 126, y + 10, 92, 26, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pillText;
      ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, width - 80, y + 27);
      ctx.textAlign = 'left';

      // Dashed divider
      y = 192;
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(width - 32, y);
      ctx.stroke();
      ctx.restore();

      // Table Header Bar (#F3F4F6) — single clean row with no duplicate amount
      y = 208;
      ctx.fillStyle = '#F3F4F6';
      drawRoundedRect(ctx, 32, y, width - 64, 30, 6);
      ctx.fill();

      ctx.fillStyle = '#4b5563';
      ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
      ctx.fillText('DESCRIPTION', 46, y + 19);
      ctx.fillText('PAYMENT METHOD', 430, y + 19);
      ctx.textAlign = 'right';
      ctx.fillText('AMOUNT PAID', width - 46, y + 19);
      ctx.textAlign = 'left';

      // Table Row
      y += 52;
      ctx.fillStyle = '#111827';
      ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Platform Registration Fee', 46, y);

      const txnRef = singleEntry?.paymentId || charge.razorpayPaymentId;
      const paymentNotes = singleEntry?.notes || history[0]?.notes;
      const subParts = [
        txnRef ? `Txn: ${txnRef}` : '',
        paymentNotes ? `Notes: ${paymentNotes}` : '',
      ].filter(Boolean);
      ctx.fillStyle = '#6b7280';
      ctx.font = '500 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText(subParts.length > 0 ? subParts.join(' · ') : 'Official Onboarding Fee', 46, y + 18);

      ctx.fillStyle = '#111827';
      ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(singleEntry?.mode && singleEntry.mode !== 'FULL' ? singleEntry.mode : charge.paymentMode || 'RAZORPAY', 430, y + 4);

      ctx.fillStyle = '#047857';
      ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(formatRs(currentPaid), width - 46, y + 4);
      ctx.textAlign = 'left';

      // Footer
      ctx.strokeStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.moveTo(32, height - 48);
      ctx.lineTo(width - 32, height - 48);
      ctx.stroke();

      ctx.fillStyle = '#6b7280';
      ctx.font = '500 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Computer-generated receipt. No physical signature required.', 34, height - 26);

      ctx.textAlign = 'right';
      ctx.fillText('Thank you for driving with SNP!', width - 34, height - 26);
      ctx.textAlign = 'left';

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
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  const displayReceiptNo =
    charge.receiptNo || `PC-${String(charge.driverId).slice(-6).toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-gray-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Navy Receipt Header */}
        <div className="bg-[#0B192C] text-white px-5 py-5 relative">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <img
                src="/snp-logo-2-light.png"
                alt="MAKE CALL SNP"
                className="h-9 w-auto object-contain mb-1.5"
              />
              <h2 className="text-lg font-black tracking-tight mt-0.5 truncate">
                Platform Registration Fee
              </h2>
            </div>
            <span
              className={`shrink-0 whitespace-nowrap text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${statusBadge.classes}`}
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
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Receipt No.</p>
              <p className="text-xs font-mono font-bold text-gray-200 mt-0.5">{displayReceiptNo}</p>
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
        <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Billed To
              </p>
              <p className="font-bold text-gray-900 mt-0.5 truncate">
                {charge.driverName || 'Driver Partner'}
              </p>
              {charge.driverPhone && (
                <p className="text-gray-500 mt-0.5">{charge.driverPhone}</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Issued On
              </p>
              <p className="font-bold text-gray-900 mt-0.5">
                {formatDateTime(charge.updatedAt)}
              </p>
              <p className="text-gray-500 mt-0.5">
                Via <span className="font-bold text-gray-700">{charge.paymentMode || 'RAZORPAY'}</span>
              </p>
            </div>
          </div>

          {/* Amount Breakdown */}
          <div className="border-t border-gray-100 pt-3 text-xs">
            <div className="flex items-center justify-between text-gray-900 font-bold text-sm">
              <span>Amount Paid</span>
              <span className="text-emerald-700">₹{paidAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => handleDownload()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B192C] hover:bg-[#142a47] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
              className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformChargeReceiptModal;

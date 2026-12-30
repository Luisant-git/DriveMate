import React, { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from '../../api/config.js';
import { FaReceipt, FaSave, FaRupeeSign, FaSyncAlt, FaSearch } from 'react-icons/fa';
import PlatformChargeReceiptModal, {
  DriverPlatformChargeRecord,
} from '../../components/common/PlatformChargeReceiptModal';

const AdminPlatformCharges: React.FC = () => {
  const [amount, setAmount] = useState<string>('0');
  const [description, setDescription] = useState<string>('Driver registration platform charge');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [charges, setCharges] = useState<DriverPlatformChargeRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<DriverPlatformChargeRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');

  const filteredCharges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return charges.filter((row) => {
      if (statusFilter !== 'ALL' && row.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (row.driverName || '').toLowerCase().includes(q) ||
        (row.driverPhone || '').toLowerCase().includes(q) ||
        (row.razorpayPaymentId || '').toLowerCase().includes(q) ||
        (row.receiptNo || '').toLowerCase().includes(q)
      );
    });
  }, [charges, searchQuery, statusFilter]);

  const fetchPlatformCharges = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('auth-token');
      const res = await fetch(`${API_BASE_URL}/api/platform-charges/admin/list`, {
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Platform Charges API is not reachable. Please restart the backend server.');
      }
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.config) {
          setAmount(String(data.config.amount ?? 0));
          setDescription(data.config.description || '');
          setIsActive(Boolean(data.config.isActive));
        }
        setCharges(Array.isArray(data.charges) ? data.charges : []);
      }
    } catch (err) {
      console.error('Failed to load platform charges:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlatformCharges();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      const token = localStorage.getItem('auth-token');
      const res = await fetch(`${API_BASE_URL}/api/platform-charges/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          amount: Number(amount || 0),
          description,
          isActive,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Platform Charges API is not reachable. Please restart the backend server.');
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save platform charge');
      }
      setSaveMessage('Platform charge amount saved successfully.');
      fetchPlatformCharges();
    } catch (err: any) {
      setSaveMessage(err.message || 'Error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  const totalCollected = charges.reduce((sum, c) => sum + Number(c.paidAmount || 0), 0);
  const totalRemaining = charges.reduce((sum, c) => sum + Number(c.remainingAmount || 0), 0);
  const paidCount = charges.filter((c) => c.paymentStatus === 'PAID').length;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Platform Charges</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Set the registration platform charge shown to drivers and track full or part payments.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchPlatformCharges}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
        >
          <FaSyncAlt className={loading ? 'animate-spin w-3.5 h-3.5' : 'w-3.5 h-3.5'} />
          Refresh
        </button>
      </div>

      {/* Config Form */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <FaRupeeSign className="text-[#0B192C]" />
            Driver Registration Platform Charge
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-gray-300 text-[#0B192C] focus:ring-[#0B192C]"
            />
            Active on Driver Registration
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block text-xs font-bold text-gray-500 uppercase">
            Platform Charge Amount (₹)
            <input
              type="number"
              min={0}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
              required
            />
          </label>

          <label className="block text-xs font-bold text-gray-500 uppercase md:col-span-2">
            Description (Shown on Driver Registration)
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., One-time driver onboarding & platform activation fee"
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs font-medium text-emerald-700">{saveMessage || ''}</div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-[#142942] text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer disabled:opacity-60"
          >
            <FaSave className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Platform Charge'}
          </button>
        </div>
      </form>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-[11px] font-bold uppercase text-gray-400">Total Collected</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1">
            ₹{totalCollected.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-[11px] font-bold uppercase text-gray-400">Total Pending Due</div>
          <div className="text-xl font-extrabold text-amber-600 mt-1">
            ₹{totalRemaining.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-[11px] font-bold uppercase text-gray-400">Paid Drivers</div>
          <div className="text-xl font-extrabold text-gray-900 mt-1">{paidCount}</div>
        </div>
      </div>

      {/* Driver Payments Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-gray-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Driver Platform Charge Payments ({filteredCharges.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <FaSearch className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search driver name, phone, payment ID…"
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
              />
            </div>
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              {(['ALL', 'PAID', 'PENDING'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                    statusFilter === status
                      ? 'bg-[#0B192C] text-white shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading payments...</div>
        ) : filteredCharges.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            {charges.length === 0
              ? 'No driver platform charge payments recorded yet.'
              : 'No matching payments found.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-500 uppercase text-[10px] font-bold border-b border-gray-200">
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Platform Fee</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCharges.map((row) => (
                  <tr key={row.id || row.driverId} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-900">{row.driverName || 'Driver'}</div>
                      <div className="text-[11px] text-gray-500">{row.driverPhone || '-'}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-900">
                      ₹{Number(row.totalAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      ₹{Number(row.paidAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          row.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : row.paymentStatus === 'PARTIAL'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {row.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-mono text-[11px]">
                      {row.razorpayPaymentId || '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {row.updatedAt ? new Date(row.updatedAt).toLocaleDateString('en-IN') : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {Number(row.paidAmount || 0) > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0B192C] hover:bg-[#142942] text-white rounded-md font-bold text-[11px] transition cursor-pointer"
                        >
                          <FaReceipt className="w-3 h-3" />
                          Receipt
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-gray-400">Unpaid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PlatformChargeReceiptModal
        isOpen={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        charge={selectedReceipt}
      />
    </div>
  );
};

export default AdminPlatformCharges;

import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../api/axiosConfig.js';

type LogStatus = 'ALL' | 'CAPTURED' | 'FAILED' | 'TIMED_OUT' | 'CREATED';

interface PaymentLog {
  id: string;
  orderId: string;
  paymentId?: string | null;
  userId?: string | null;
  userRole?: string | null;
  userName?: string | null;
  userPhone?: string | null;
  purpose?: string | null;
  referenceId?: string | null;
  amount: number;
  currency: string;
  status: string;
  errorDescription?: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_TABS: { key: LogStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'CAPTURED', label: 'Captured' },
  { key: 'FAILED', label: 'Failed' },
  { key: 'TIMED_OUT', label: 'Timed Out' },
  { key: 'CREATED', label: 'Created' },
];

const statusBadgeClass = (status: string) => {
  switch (status) {
    case 'CAPTURED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'FAILED':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'TIMED_OUT':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'CREATED':
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200';
  }
};

const formatPurpose = (purpose?: string | null) => {
  switch (purpose) {
    case 'DRIVER_PACKAGE':
      return 'Driver Package';
    case 'DRIVER_PACKAGE_REMAINING':
      return 'Package Remaining Due';
    case 'CUSTOMER_BOOKING':
      return 'Customer Booking';
    default:
      return purpose || 'Payment';
  }
};

export default function PaymentLogs() {
  const [logs, setLogs] = useState<PaymentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<LogStatus>('ALL');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<Record<LogStatus, number>>({
    ALL: 0,
    CAPTURED: 0,
    FAILED: 0,
    TIMED_OUT: 0,
    CREATED: 0,
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        status,
        page,
        limit: 15,
      };
      if (search.trim()) params.search = search.trim();
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      const res = await apiClient.get('/payments/admin/logs', { params });
      if (res.data?.success) {
        setLogs(res.data.logs || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
        if (res.data.counts) setCounts(res.data.counts);
      }
    } catch (err) {
      console.error('Error fetching payment logs:', err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [status, search, fromDate, toDate, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleReset = () => {
    setStatus('ALL');
    setSearch('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Razorpay Payment Logs</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Track online payment attempts across drivers and customers
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLogs}
          className="px-3.5 py-2 rounded-lg bg-[#0B192C] hover:bg-[#1E3E62] text-white text-xs font-bold transition"
        >
          Refresh
        </button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => {
          const active = status === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setStatus(t.key);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                active
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
              }`}
            >
              {t.label} ({counts[t.key] ?? 0})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Search
          </label>
          <input
            type="text"
            placeholder="Name, phone, order ID, payment ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 transition"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-sm text-gray-500">
          Loading payment logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-sm text-gray-500">
          No payment logs found.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {logs.map((log) => (
              <div key={log.id} className="bg-white border border-gray-200 rounded-xl p-3.5 space-y-2 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {log.userName || 'Unknown User'}
                      {log.userRole && (
                        <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                          {log.userRole}
                        </span>
                      )}
                    </p>
                    {log.userPhone && <p className="text-xs text-gray-500">{log.userPhone}</p>}
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${statusBadgeClass(log.status)}`}>
                    {log.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                  <span className="text-gray-600 font-medium">{formatPurpose(log.purpose)}</span>
                  <span className="text-sm font-black text-gray-900">₹{Number(log.amount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[11px] text-gray-500 space-y-0.5">
                  <p className="font-mono truncate">Order: {log.orderId}</p>
                  {log.paymentId && <p className="font-mono truncate">Payment: {log.paymentId}</p>}
                  <p>{new Date(log.createdAt).toLocaleString('en-IN')}</p>
                  {log.errorDescription && (
                    <p className="text-red-600 font-medium">{log.errorDescription}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto bg-white border border-gray-200 rounded-xl">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">Date &amp; Time</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">User</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">Purpose</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">Order / Payment ID</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500 text-right">Amount</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase text-gray-500">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-900">
                        {log.userName || '—'}
                        {log.userRole && (
                          <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                            {log.userRole}
                          </span>
                        )}
                      </div>
                      {log.userPhone && <div className="text-[11px] text-gray-500">{log.userPhone}</div>}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">{formatPurpose(log.purpose)}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <div className="text-gray-800">{log.orderId}</div>
                      {log.paymentId && <div className="text-emerald-700">{log.paymentId}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-black text-gray-900 whitespace-nowrap">
                      ₹{Number(log.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${statusBadgeClass(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-red-600 max-w-xs truncate">
                      {log.errorDescription || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 text-xs">
            <p className="text-gray-600">
              Showing <span className="font-bold text-gray-900">{logs.length}</span> of{' '}
              <span className="font-bold text-gray-900">{total}</span> logs
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 font-bold text-gray-700 disabled:opacity-40 transition"
              >
                Previous
              </button>
              <span className="font-bold text-gray-700 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 font-bold text-gray-700 disabled:opacity-40 transition"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

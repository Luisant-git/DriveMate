import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../../api/config.js';
import { FaBullhorn, FaPlus, FaSave, FaTrashAlt } from 'react-icons/fa';

const QUICK_TEMPLATES = [
  '🎄 Christmas Offer: Special Festive Discount on Outstation Trips!',
  '🎉 Happy New Year! Book Verified Acting Drivers 24/7',
  '✨ Weekend Special: Safe & Reliable Chauffeurs Across Bengaluru & Mysuru',
];

const AdminTopBanner: React.FC = () => {
  const [messages, setMessages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [newMessage, setNewMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/top-banner`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.banner) {
          setMessages(Array.isArray(data.banner.messages) ? data.banner.messages : []);
          setIsActive(Boolean(data.banner.isActive));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persistBanner = async (nextMessages: string[], nextActive: boolean, successText?: string) => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const token = localStorage.getItem('auth-token');
      const cleaned = nextMessages.map((m) => m.trim()).filter(Boolean);
      const finalActive = cleaned.length === 0 ? false : nextActive;
      const res = await fetch(`${API_BASE_URL}/api/top-banner`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          messages: cleaned,
          isActive: finalActive,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Top Banner API is not reachable. Please restart the backend server.');
      }
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to save top bar offers');
      }
      setMessages(Array.isArray(data.banner.messages) ? data.banner.messages : []);
      setIsActive(Boolean(data.banner.isActive));
      setSaveMsg(successText || 'Top bar offers saved and live!');
    } catch (err: any) {
      setSaveMsg(err.message || 'Error saving offers');
    } finally {
      setSaving(false);
    }
  };

  const handleAddMessage = () => {
    const trimmed = newMessage.trim();
    if (!trimmed) return;
    const updated = [...messages, trimmed];
    setMessages(updated);
    setIsActive(true);
    setNewMessage('');
    persistBanner(updated, true, 'Offer added and saved!');
  };

  const handleUpdateMessage = (idx: number, value: string) => {
    setMessages((prev) => prev.map((m, i) => (i === idx ? value : m)));
  };

  const handleRemoveMessage = (idx: number) => {
    const updated = messages.filter((_, i) => i !== idx);
    const nextActive = updated.length > 0 ? isActive : false;
    setMessages(updated);
    setIsActive(nextActive);
    persistBanner(updated, nextActive, 'Offer removed and saved!');
  };

  const handleSave = async () => {
    await persistBanner(messages, isActive);
  };

  const activePreviewItems = messages.map((m) => m.trim()).filter(Boolean);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <style>{`
        @keyframes adminBannerMarquee {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        .admin-banner-track {
          display: inline-flex;
          white-space: nowrap;
          animation: adminBannerMarquee 18s linear infinite;
        }
      `}</style>

      <div>
        <h2 className="text-xl font-bold text-gray-900">Top Bar Offers</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Add festive offers (Christmas, New Year, etc.) or announcements that auto-scroll in the website top bar.
        </p>
      </div>

      {/* Live Preview */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2 shadow-2xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          Live Top Bar Preview
        </div>
        <div className="bg-gradient-to-r from-[#13315C] via-[#1E4D7B] to-[#13315C] text-white rounded-xl px-4 py-2 overflow-hidden border border-sky-400/30">
          {isActive && activePreviewItems.length > 0 ? (() => {
            const repeatCount = Math.max(4, Math.ceil(10 / activePreviewItems.length));
            const halfTrack = Array.from({ length: repeatCount }, () => activePreviewItems).flat();
            return (
              <div className="overflow-hidden w-full">
                <div
                  className="admin-banner-track text-xs font-semibold tracking-normal"
                  style={{
                    minWidth: 'max-content',
                    animationDuration: '65s',
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
                  }}
                >
                  {[...halfTrack, ...halfTrack].map((msg, i) => (
                    <span key={i} className="inline-flex items-center mx-6">
                      {msg}
                      <span className="ml-6 text-amber-300">✦</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })() : (
            <div className="text-center text-xs font-semibold text-white/85">
              Hidden on Website (add an offer &amp; enable toggle to show)
            </div>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <FaBullhorn className="text-[#0B192C]" />
            Offer Messages ({messages.length})
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsActive(checked);
                persistBanner(messages, checked, checked ? 'Top bar enabled!' : 'Top bar hidden!');
              }}
              className="rounded border-gray-300 text-[#0B192C] focus:ring-[#0B192C]"
            />
            Enable Auto-Scroll Offers on Website
          </label>
        </div>

        {/* Add new offer */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddMessage();
              }
            }}
            placeholder="Type offer text (e.g. 🎄 Christmas Offer: 15% OFF on Outstation Trips)…"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
          />
          <button
            type="button"
            onClick={handleAddMessage}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B192C] hover:bg-[#142942] text-white text-xs font-bold rounded-lg transition cursor-pointer"
          >
            <FaPlus className="w-3 h-3" />
            Add Offer
          </button>
        </div>

        {/* Quick Templates */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-gray-400 uppercase">Quick Add:</span>
          {QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => {
                const updated = [...messages, tpl];
                setMessages(updated);
                setIsActive(true);
                persistBanner(updated, true, 'Offer added and saved!');
              }}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-gray-700 transition cursor-pointer"
            >
              + {tpl}
            </button>
          ))}
        </div>

        {/* Existing list */}
        {loading ? (
          <div className="text-xs text-gray-400 py-4">Loading offers...</div>
        ) : (
          <div className="space-y-2.5">
            {messages.map((msg, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-400 w-6 text-center">{idx + 1}.</span>
                <input
                  type="text"
                  value={msg}
                  onChange={(e) => handleUpdateMessage(idx, e.target.value)}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0B192C]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveMessage(idx)}
                  title="Remove offer"
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                >
                  <FaTrashAlt className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
          <div className="text-xs font-semibold text-emerald-700">{saveMsg || ''}</div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-[#142942] text-white text-xs font-bold px-5 py-2.5 rounded-lg transition cursor-pointer disabled:opacity-60"
          >
            <FaSave className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Top Bar Offers'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminTopBanner;

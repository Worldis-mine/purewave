import { CheckCircle2, Mail, MapPin, Phone, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { useAdminData } from '../context/AdminDataContext';
import { formatDate } from '../lib/formatters';

const TABS = ['all', 'pending', 'approved', 'rejected'];

export function DealersPage() {
  const { dealers, approveDealer, rejectDealer } = useAdminData();
  const [activeTab, setActiveTab] = useState('all');
  const [busyUid, setBusyUid] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = useMemo(() => {
    if (activeTab === 'all') return dealers;
    return dealers.filter((d) => d.dealerStatus === activeTab);
  }, [dealers, activeTab]);

  const handleApprove = async (uid) => {
    setBusyUid(uid);
    try {
      await approveDealer(uid);
    } finally {
      setBusyUid('');
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyUid(rejectTarget.uid);
    try {
      await rejectDealer(rejectTarget.uid, rejectReason);
      setRejectTarget(null);
      setRejectReason('');
    } finally {
      setBusyUid('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dealer Approvals</h1>
        <p className="text-sm text-slate-500">
          Approving updates both Firestore <code>users</code> and <code>dealers</code>{' '}
          so wholesale access unlocks live on Android.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const count =
            tab === 'all'
              ? dealers.length
              : dealers.filter((d) => d.dealerStatus === tab).length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize transition ${
                activeTab === tab
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          No dealers in this category yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((dealer) => {
            const isBusy = busyUid === dealer.uid;
            return (
              <div
                key={dealer.uid}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {dealer.businessName || 'Unnamed Business'}
                      </h2>
                      <p className="text-sm text-slate-600">{dealer.name}</p>
                    </div>
                    <StatusBadge status={dealer.dealerStatus} />
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> {dealer.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> {dealer.phone || '—'}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {[dealer.businessAddress, dealer.city, dealer.state]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                    {dealer.gstNumber ? (
                      <p className="font-semibold text-slate-700">
                        GSTIN: {dealer.gstNumber}
                      </p>
                    ) : null}
                    <p className="text-slate-400">
                      Applied: {formatDate(dealer.createdAt)}
                    </p>
                  </div>

                  {dealer.dealerStatus === 'rejected' && dealer.rejectionReason ? (
                    <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                      Reason: {dealer.rejectionReason}
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {dealer.dealerStatus !== 'approved' ? (
                    <button
                      disabled={isBusy}
                      onClick={() => handleApprove(dealer.uid)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isBusy ? 'Saving...' : 'Approve Dealer'}
                    </button>
                  ) : null}
                  {dealer.dealerStatus !== 'rejected' ? (
                    <button
                      disabled={isBusy}
                      onClick={() => setRejectTarget(dealer)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rejectTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Reject {rejectTarget.businessName}?
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Optionally provide a reason shown on the dealer&apos;s app screen.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="e.g. Invalid GST document or incomplete address"
              className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-rose-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyUid === rejectTarget.uid}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

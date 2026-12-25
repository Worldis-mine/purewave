import { Calendar, MapPin, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { useAdminData } from '../context/AdminDataContext';
import { SERVICE_STATUSES } from '../lib/constants';
import { formatDate, formatLabel } from '../lib/formatters';

export function ServiceDeskPage() {
  const { serviceRequests, updateServiceRequest } = useAdminData();
  const [statusFilter, setStatusFilter] = useState('all');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savingId, setSavingId] = useState('');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return serviceRequests;
    return serviceRequests.filter((s) => s.status === statusFilter);
  }, [serviceRequests, statusFilter]);

  const handleStatusChange = async (bookingId, status) => {
    setSavingId(bookingId);
    try {
      await updateServiceRequest(bookingId, { status });
    } finally {
      setSavingId('');
    }
  };

  const handleSaveNote = async (bookingId, currentNote) => {
    setSavingId(bookingId);
    try {
      await updateServiceRequest(bookingId, {
        adminNote: (noteDrafts[bookingId] ?? currentNote ?? '').trim(),
      });
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Service Desk</h1>
        <p className="text-sm text-slate-500">
          Manage installation, filter replacement, repair &amp; AMC bookings from customers.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', ...SERVICE_STATUSES].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === status
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {status === 'all' ? 'All' : formatLabel(status)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          No service bookings yet. Customer service booking form lands in Module 8.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((req) => (
            <div
              key={req.bookingId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-bold text-sky-700">
                    {req.bookingId}
                  </p>
                  <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900">
                    <Wrench className="h-4 w-4 text-sky-600" />
                    {req.issueType || 'Service Request'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {req.productName || 'Water Purifier'} · {req.customerName || req.userId}
                  </p>
                </div>
                <StatusBadge status={req.status} />
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Preferred Date: {req.preferredDate || '—'} · Created:{' '}
                  {formatDate(req.createdAt)}
                </p>
                {req.address ? (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {typeof req.address === 'string'
                      ? req.address
                      : [req.address.line1, req.address.city, req.address.pincode]
                          .filter(Boolean)
                          .join(', ')}
                  </p>
                ) : null}
                {req.notes ? (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-slate-700">
                    {req.notes}
                  </p>
                ) : null}
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <select
                  value={req.status}
                  disabled={savingId === req.bookingId}
                  onChange={(e) => handleStatusChange(req.bookingId, e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800"
                >
                  {SERVICE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatLabel(s)}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    value={noteDrafts[req.bookingId] ?? req.adminNote ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((p) => ({
                        ...p,
                        [req.bookingId]: e.target.value,
                      }))
                    }
                    placeholder="Technician / dispatch note..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-sky-500 focus:bg-white"
                  />
                  <button
                    disabled={savingId === req.bookingId}
                    onClick={() => handleSaveNote(req.bookingId, req.adminNote)}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  IndianRupee,
  Instagram,
  Loader2,
  Package,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '../components/StatusBadge';
import { useAdminData } from '../context/AdminDataContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime, formatLabel } from '../lib/formatters';

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { metrics, orders, dealers, serviceRequests, newOrderIds } = useAdminData();
  const [connectingIg, setConnectingIg] = useState(false);
  const [igError, setIgError] = useState('');

  const handleConnectInstagram = async () => {
    if (connectingIg) return;
    setIgError('');
    if (!user || !isAdmin) {
      setIgError('Sign in with an authorized Admin account to connect Instagram.');
      return;
    }

    setConnectingIg(true);
    try {
      const idToken = await user.getIdToken(true);
      const res = await fetch('/api/instagram/start', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Request failed with status ${res.status}.`);
      }
      if (typeof data?.authUrl !== 'string' || !data.authUrl.startsWith('https://')) {
        throw new Error('Server did not return a valid authorization URL.');
      }
      window.location.assign(data.authUrl);
    } catch (err) {
      setIgError(err?.message || 'Unable to start Instagram authorization.');
      setConnectingIg(false);
    }
  };

  const kpis = [
    {
      label: 'Total Orders',
      value: metrics.totalOrders,
      icon: ShoppingBag,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Pending Orders',
      value: metrics.pendingOrders,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Completed Orders',
      value: metrics.completedOrders,
      icon: CheckCircle2,
      accent: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Order Revenue',
      value: formatCurrency(metrics.revenue),
      icon: IndianRupee,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Customers',
      value: metrics.totalCustomers,
      icon: Users,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Dealers',
      value: metrics.totalDealers,
      icon: Briefcase,
      accent: 'bg-cyan-50 text-cyan-600',
    },
    {
      label: 'Pending Approvals',
      value: metrics.pendingDealers,
      icon: Briefcase,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Open Services',
      value: metrics.pendingServices,
      icon: Wrench,
      accent: 'bg-rose-50 text-rose-600',
    },
  ];

  const recentOrders = orders.slice(0, 8);
  const pendingDealers = dealers.filter((d) => d.dealerStatus === 'pending').slice(0, 4);
  const openServices = serviceRequests
    .filter((s) => ['open', 'assigned', 'in_progress'].includes(s.status))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time snapshot across mobile orders, dealer approvals &amp; service desk.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Package className="h-4 w-4 text-sky-600" />
          <span>{metrics.totalProducts} products synced</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {label}
              </p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Orders (Live)</h2>
              <p className="text-xs text-slate-500">
                New orders from Android appear automatically without refresh
              </p>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {recentOrders.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">
                No orders yet. Place a test order from the Android app to see it stream in live.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr
                      key={order.orderId}
                      className={`hover:bg-slate-50 ${
                        newOrderIds.has(order.orderId) ? 'new-order-flash' : ''
                      }`}
                    >
                      <td className="px-5 py-3 font-mono text-xs font-bold text-sky-700">
                        {order.orderId}
                        {newOrderIds.has(order.orderId) ? (
                          <span className="ml-2 rounded bg-cyan-100 px-1.5 py-0.5 text-[10px] font-bold text-cyan-800">
                            NEW
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {order.businessName || order.customerName || '—'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={order.userRole}
                          label={formatLabel(order.userRole)}
                          tone={order.userRole === 'dealer' ? 'primary' : 'neutral'}
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Pending Dealers</h2>
              <Link
                to="/dealers"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                Manage
              </Link>
            </div>
            {pendingDealers.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">No pending applications.</p>
            ) : (
              <div className="space-y-3">
                {pendingDealers.map((d) => (
                  <div
                    key={d.uid}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {d.businessName || d.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {d.city || '—'} · {d.phone || d.email}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Service Queue</h2>
              <Link
                to="/service-desk"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                Open desk
              </Link>
            </div>
            {openServices.length === 0 ? (
              <p className="py-4 text-sm text-slate-400">No open service tickets.</p>
            ) : (
              <div className="space-y-3">
                {openServices.map((s) => (
                  <div
                    key={s.bookingId}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {s.productName || s.issueType}
                      </p>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {s.issueType} · {s.preferredDate || '—'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Instagram className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Integrations</h2>
                <p className="text-xs text-slate-500">
                  Meta Instagram Unified Login
                </p>
              </div>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-slate-500">
              Authorize your Instagram Professional account securely via Meta Unified
              Login. Tokens are validated and stored server-side only.
            </p>

            {igError ? (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{igError}</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleConnectInstagram}
              disabled={!isAdmin || connectingIg}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {connectingIg ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to Meta...
                </>
              ) : (
                <>
                  <Instagram className="h-4 w-4" />
                  Connect Instagram
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

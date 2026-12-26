import { Check, Copy, Eye, MapPin, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '../components/StatusBadge';
import { useAdminData } from '../context/AdminDataContext';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../lib/constants';
import { formatCurrency, formatDateTime, formatLabel } from '../lib/formatters';

export function OrdersPage() {
  const { orders, newOrderIds, updateOrder } = useAdminData();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const handleCopyId = async (orderId) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (roleFilter !== 'all' && order.userRole !== roleFilter) return false;
      if (statusFilter !== 'all' && order.orderStatus !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        order.orderId,
        order.customerName,
        order.address?.fullName,
        order.address?.phone,
        order.businessName,
        order.customerEmail,
        order.customerPhone,
        order.poNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, search, roleFilter, statusFilter]);

  const activeOrder = selectedOrder
    ? orders.find((o) => o.orderId === selectedOrder.orderId) || selectedOrder
    : null;

  const handleUpdate = async (orderId, patch) => {
    setSaving(true);
    try {
      await updateOrder(orderId, patch);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
        <p className="text-sm text-slate-500">
          View and manage all Customer retail and Dealer bulk orders in real time.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, name, phone, PO..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500 focus:bg-white"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-500"
        >
          <option value="all">All Roles</option>
          <option value="customer">Customer</option>
          <option value="dealer">Dealer (B2B)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-500"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {formatLabel(s)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">
              No matching orders found.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Units</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((order) => (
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
                          LIVE
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {order.businessName || order.address?.fullName || order.customerName || '—'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {order.address?.fullName &&
                        order.customerName &&
                        order.address.fullName !== order.customerName &&
                        !order.businessName
                          ? `Acct: ${order.customerName} · `
                          : ''}
                        {order.address?.phone || order.customerPhone || order.customerEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={order.userRole}
                        tone={order.userRole === 'dealer' ? 'primary' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{order.itemCount || 0}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.orderStatus}
                        disabled={saving}
                        onChange={(e) =>
                          handleUpdate(order.orderId, { orderStatus: e.target.value })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-sky-500"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {formatLabel(s)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {activeOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Order Details</p>
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-lg font-extrabold text-sky-700">
                    {activeOrder.orderId}
                  </h2>
                  <button
                    onClick={() => handleCopyId(activeOrder.orderId)}
                    className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 hover:text-sky-700"
                    title="Copy Order ID"
                  >
                    {copiedId === activeOrder.orderId ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase text-slate-400">Buyer</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {activeOrder.businessName || activeOrder.customerName}
                  </p>
                  <p className="text-xs text-slate-600">{activeOrder.customerEmail}</p>
                  <p className="text-xs text-slate-600">{activeOrder.customerPhone}</p>
                  {activeOrder.gstNumber ? (
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      GST: {activeOrder.gstNumber}
                    </p>
                  ) : null}
                  {activeOrder.poNumber ? (
                    <p className="text-xs font-medium text-slate-700">
                      PO: {activeOrder.poNumber}
                    </p>
                  ) : null}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Delivery Address
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {activeOrder.address?.line1}
                  </p>
                  <p className="text-xs text-slate-600">
                    {activeOrder.address?.city}, {activeOrder.address?.state} -{' '}
                    {activeOrder.address?.pincode}
                  </p>
                  {activeOrder.address?.latitude && activeOrder.address?.longitude ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${activeOrder.address.latitude}&mlon=${activeOrder.address.longitude}#map=16/${activeOrder.address.latitude}/${activeOrder.address.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" /> View on OpenStreetMap
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Order Status
                  </label>
                  <select
                    value={activeOrder.orderStatus}
                    disabled={saving}
                    onChange={(e) =>
                      handleUpdate(activeOrder.orderId, { orderStatus: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {formatLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Payment Status
                  </label>
                  <select
                    value={activeOrder.paymentStatus}
                    disabled={saving}
                    onChange={(e) =>
                      handleUpdate(activeOrder.orderId, {
                        paymentStatus: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800"
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {formatLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Item</th>
                      <th className="px-3 py-2.5">Qty</th>
                      <th className="px-3 py-2.5">Unit</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(activeOrder.items || []).map((item, idx) => (
                      <tr key={item.productId || idx}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {item.name}
                        </td>
                        <td className="px-3 py-2.5">{item.quantity}</td>
                        <td className="px-3 py-2.5">{formatCurrency(item.unitPrice)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          {formatCurrency(item.lineTotal || item.unitPrice * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span className="text-slate-500">
                  Placed: {formatDateTime(activeOrder.createdAt)}
                  {activeOrder.paymentId ? ` · Pay ID: ${activeOrder.paymentId}` : ''}
                </span>
                <span className="text-lg font-extrabold text-sky-700">
                  Total: {formatCurrency(activeOrder.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

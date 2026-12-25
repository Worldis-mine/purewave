import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useAdminData } from '../context/AdminDataContext';
import { formatCurrency, formatDate } from '../lib/formatters';

export function CustomersPage() {
  const { customers, orders } = useAdminData();
  const [search, setSearch] = useState('');

  const orderStatsByUser = useMemo(() => {
    const stats = {};
    orders.forEach((order) => {
      if (!order.userId) return;
      if (!stats[order.userId]) stats[order.userId] = { count: 0, spent: 0 };
      stats[order.userId].count += 1;
      if (order.orderStatus !== 'cancelled') {
        stats[order.userId].spent += Number(order.total || 0);
      }
    });
    return stats;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.email, c.phone, c.referralCode]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [customers, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
        <p className="text-sm text-slate-500">
          Registered retail customer accounts synced live from Firestore.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500 focus:bg-white"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-400">
              No customers registered yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Referral</th>
                  <th className="px-4 py-3">Addresses</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spend</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((customer) => {
                  const st = orderStatsByUser[customer.uid] || { count: 0, spent: 0 };
                  return (
                    <tr key={customer.uid} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{customer.name}</p>
                        <p className="text-xs text-slate-400">{customer.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {customer.phone || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-sky-700">
                        {customer.referralCode || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {Array.isArray(customer.savedAddresses)
                          ? customer.savedAddresses.length
                          : 0}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {st.count}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">
                        {formatCurrency(st.spent)}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {formatDate(customer.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

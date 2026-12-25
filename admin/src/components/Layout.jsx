import {
  Briefcase,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { useAdminData } from '../context/AdminDataContext';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/orders', label: 'Orders', icon: ShoppingBag, badgeKey: 'pendingOrders' },
  { to: '/dealers', label: 'Dealers', icon: Briefcase, badgeKey: 'pendingDealers' },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/service-desk', label: 'Service Desk', icon: Wrench, badgeKey: 'pendingServices' },
];

export function Layout() {
  const { profile, logout } = useAuth();
  const { metrics, syncReady, syncError, lastUpdatedAt } = useAdminData();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 text-white shadow-sm">
            <Droplets className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">
              PureWave<span className="text-cyan-400">.</span>
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Admin Console
            </p>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey, end }) => {
          const badgeCount = badgeKey ? metrics[badgeKey] : 0;
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4.5 w-4.5" />
                {label}
              </span>
              {badgeCount > 0 ? (
                <span className="rounded-full bg-cyan-400 px-2 py-0.5 text-[11px] font-bold text-slate-950">
                  {badgeCount}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 rounded-xl bg-slate-800/70 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">
            {profile?.name || 'Admin'}
          </p>
          <p className="truncate text-[11px] text-slate-400">{profile?.email}</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-rose-500 hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{navContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-sm font-semibold text-slate-600 sm:inline">
              Water Purifier E-Commerce Management
            </span>
          </div>

          <div className="flex items-center gap-3">
            {syncError ? (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                Sync Error
              </span>
            ) : (
              <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1">
                <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-emerald-700">
                  {syncReady ? 'LIVE FIRESTORE' : 'CONNECTING'}
                </span>
              </div>
            )}
            {lastUpdatedAt ? (
              <span className="hidden text-xs text-slate-400 md:inline">
                {lastUpdatedAt.toLocaleTimeString('en-IN')}
              </span>
            ) : null}
          </div>
        </header>

        {syncError ? (
          <div className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6">
            {syncError}
          </div>
        ) : null}

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

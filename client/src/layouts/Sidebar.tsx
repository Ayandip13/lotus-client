import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  FileText,
  ArrowLeftRight,
  Users,
  ShieldCheck,
  LogOut,
  Calculator,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { SignOutModal } from '../components/ui/SignOutModal';
import { useAuth } from '../features/auth/context/AuthContext';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const navItems = [
  {
    name: 'Booking & Events',
    href: '/bookings',
    icon: CalendarDays,
    description: 'Upcoming & past catering jobs',
  },
  {
    name: 'Invoice & Billing',
    href: '/invoices',
    icon: FileText,
    description: 'Bills, GST/Estimated & PDFs',
  },
  {
    name: 'Income & Expenses',
    href: '/transactions',
    icon: ArrowLeftRight,
    description: 'Daily cash in & cash out',
  },
  {
    name: 'Partner Accounts',
    href: '/partners',
    icon: Users,
    description: 'Contributions & balances',
  },
  {
    name: 'Accounts',
    href: '/accounts',
    icon: Calculator,
    description: 'Event profit, collections & dues',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { partner, user, logout } = useAuth();
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);

  return (
    <>
        {/* Desktop Sidebar Navigation */}
      <aside
        className={cn(
          'hidden lg:flex lg:static lg:translate-x-0 w-60 xl:w-64 shrink-0 flex-col bg-white border-r border-slate-200/80 print:hidden'
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center px-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-semibold text-xs tracking-tight">
              LC
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-900 leading-tight">Lotus Caterer</h1>
              <p className="text-[11px] text-slate-500">Business Khata</p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] transition-colors select-none',
                    isActive
                      ? 'bg-emerald-50/80 text-emerald-800 font-semibold'
                      : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
                      )}
                    />
                    <span className="truncate">{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Partner Info & Sign Out Footer */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs text-slate-800 font-medium min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">{partner?.name || 'Partner Account'}</span>
            </div>
            {user && (
              <span className="text-[11px] text-slate-400 font-mono shrink-0">@{user.username}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsSignOutModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50/70 border border-slate-200/80 hover:border-rose-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Confirmation Alert Modal */}
      <SignOutModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirm={() => {
          onClose?.();
          logout();
        }}
      />
    </>
  );
};

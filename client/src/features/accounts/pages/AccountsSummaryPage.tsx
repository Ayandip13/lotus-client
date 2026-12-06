import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Search,
  CalendarDays,
  MapPin,
  Eye,
  RefreshCw,
  X,
  AlertCircle,
  Users,
  Wallet,
  Landmark,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Building2,
} from 'lucide-react';
import {
  useEventsAccountsSummary,
  usePartnerSummaries,
  usePartnerDetails,
  useOverallSummary,
} from '../hooks/useAccounts';
import { useTransactions } from '../../transactions/hooks/useTransactions';
import { formatINR, formatDate } from '../../transactions/components/TransactionTable';
import { Transaction } from '../../transactions/types/transaction.types';
import { TransactionDetailsModal } from '../../transactions/components/TransactionDetailsModal';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Alert } from '../../../components/ui/Alert';
import { Skeleton, SkeletonTable } from '../../../components/ui/Skeleton';

export const AccountsSummaryPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [onlyWithDue, setOnlyWithDue] = useState(false);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [showCommonExpenses, setShowCommonExpenses] = useState(false);
  const [inspectTx, setInspectTx] = useState<Transaction | null>(null);

  const { data: overallSummary } = useOverallSummary();
  const { data: commonExpensesData, isLoading: isCommonExpensesLoading } = useTransactions({
    transactionType: 'BUSINESS_EXPENSE',
    paymentSource: 'COMMON_BUSINESS',
    limit: 20,
    sortBy: 'transactionDate',
    sortOrder: 'desc',
  });
  const commonExpensesList = commonExpensesData?.items || [];

  const { data: partnerSummaries = [], isLoading: isPartnersLoading } = usePartnerSummaries();
  const { data: partnerDetails, isLoading: isPartnerDetailsLoading } = usePartnerDetails(
    selectedPartnerId || ''
  );

  const selectedPartnerSummary = partnerSummaries.find(
    (p) => p.partnerId === selectedPartnerId
  );

  const { data, isLoading, isError, error, isFetching } = useEventsAccountsSummary(
    startDate || undefined,
    endDate || undefined
  );

  const summary = data?.summary || {
    totalCollection: 0,
    totalExpenses: 0,
    totalProfit: 0,
    totalInvoiced: 0,
    totalDue: 0,
  };

  const general = data?.general;
  const rawEvents = data?.events || [];

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawEvents.filter((ev) => {
      if (onlyWithDue && ev.dueAmount <= 0) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        (ev.guestName || '').toLowerCase().includes(q) ||
        (ev.guestPhone || '').toLowerCase().includes(q) ||
        (ev.guestAddress || '').toLowerCase().includes(q)
      );
    });
  }, [rawEvents, search, onlyWithDue]);

  const showGeneralRow =
    !search.trim() &&
    !startDate &&
    !endDate &&
    general &&
    (!onlyWithDue || general.dueAmount > 0) &&
    (general.totalCollection > 0 ||
      general.totalExpenses > 0 ||
      general.totalInvoiced > 0 ||
      general.dueAmount > 0);

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Accounts &amp; Profit Summary
            </h1>
            {isFetching && !isLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Financial overview of collections, expenses, net profit, and pending dues across every event
          </p>
        </div>
      </div>

      {/* 1b. Top Section: All 3 Partners Quick Cards (Click to View Partner Details) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>All 3 Partners (Click a partner to view details)</span>
          </div>
          {selectedPartnerId && (
            <button
              type="button"
              onClick={() => setSelectedPartnerId(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Partner Details</span>
            </button>
          )}
        </div>

        {isPartnersLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {partnerSummaries.map((p) => {
              const isSelected = p.partnerId === selectedPartnerId;
              return (
                <button
                  key={p.partnerId}
                  type="button"
                  onClick={() =>
                    setSelectedPartnerId((prev) => (prev === p.partnerId ? null : p.partnerId))
                  }
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-600 bg-white shadow-md ring-2 ring-emerald-500/15'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs ${
                          isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {p.partnerName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block leading-tight">
                          {p.partnerName}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {p.partnerPhone || 'Equal Partner'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {isSelected ? 'Selected ✓' : 'View Details →'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px]">
                    <div className="bg-emerald-50/70 rounded-lg p-1.5">
                      <span className="text-emerald-800 block text-[10px]">Cash Held</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {formatINR(p.cashInHand ?? 0)}
                      </span>
                    </div>
                    <div className="bg-blue-50/70 rounded-lg p-1.5">
                      <span className="text-blue-800 block text-[10px]">Joma</span>
                      <span className="font-mono font-bold text-blue-700">
                        {formatINR(p.totalContributions)}
                      </span>
                    </div>
                    <div className="bg-rose-50/70 rounded-lg p-1.5">
                      <span className="text-rose-800 block text-[10px]">Khoroch</span>
                      <span className="font-mono font-bold text-rose-700">
                        {formatINR(p.totalPersonallyPaidExpenses)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Partner Details Drawer / Panel */}
        {selectedPartnerSummary && (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-emerald-50/50 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedPartnerSummary.partnerName} — Account Details
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedPartnerSummary.transactionCount} recorded entries for this partner
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" className="bg-emerald-600 text-white border-0 gap-1">
                  <Wallet className="w-3 h-3" />
                  Cash in Hand: {formatINR(selectedPartnerSummary.cashInHand ?? 0)}
                </Badge>
                <Badge variant="default" className="bg-blue-600 text-white border-0 gap-1">
                  <Landmark className="w-3 h-3" />
                  Joma: {formatINR(selectedPartnerSummary.totalContributions)}
                </Badge>
                <Badge variant="outline" className="border-rose-200 text-rose-700 bg-rose-50/60 gap-1">
                  <ArrowUpRight className="w-3 h-3" />
                  Khoroch: {formatINR(selectedPartnerSummary.totalPersonallyPaidExpenses)}
                </Badge>
              </div>
            </div>

            {isPartnerDetailsLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !partnerDetails?.transactions || partnerDetails.transactions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No transactions recorded yet for {selectedPartnerSummary.partnerName}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {partnerDetails.transactions.map((tx: Transaction) => (
                  <div
                    key={tx._id}
                    className="p-3.5 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {tx.transactionType === 'PARTNER_CONTRIBUTION' ? (
                          <Badge variant="default" className="bg-blue-600 text-white border-0 text-[10px] py-0.5">
                            Contribution
                          </Badge>
                        ) : tx.transactionType === 'BUSINESS_INCOME' ? (
                          <Badge variant="success" className="text-[10px] py-0.5 gap-1">
                            <ArrowDownLeft className="w-3 h-3" />
                            Cash In
                          </Badge>
                        ) : (
                          <Badge variant="danger" className="text-[10px] py-0.5 gap-1">
                            <ArrowUpRight className="w-3 h-3" />
                            Expense
                          </Badge>
                        )}
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(tx.transactionDate)}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900">{tx.description}</p>
                      {tx.relatedEvent && (
                        <span className="text-[11px] text-slate-500 block">
                          Event: {tx.relatedEvent.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span
                        className={`font-mono font-bold text-sm ${
                          tx.transactionType === 'PARTNER_CONTRIBUTION'
                            ? 'text-blue-600'
                            : tx.transactionType === 'BUSINESS_INCOME'
                            ? 'text-emerald-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {tx.transactionType === 'PARTNER_CONTRIBUTION' ||
                        tx.transactionType === 'BUSINESS_INCOME'
                          ? '+'
                          : '-'}
                        {formatINR(tx.amount)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs px-2"
                        onClick={() => setInspectTx(tx)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1c. Common Business Expense Section */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Common Business Expenses</h3>
              <p className="text-xs text-slate-500">
                Expenses paid directly from the Common Business Account (UPI / Bank / Cheque)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs">
              <span className="text-rose-700 font-semibold mr-1.5">Common Expenses:</span>
              <span className="font-mono font-bold text-rose-700">
                {formatINR(overallSummary?.commonAccountExpenses ?? 0)}
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs">
              <span className="text-slate-600 font-semibold mr-1.5">Common Balance:</span>
              <span className="font-mono font-bold text-slate-900">
                {formatINR(overallSummary?.commonBusinessBalance ?? 0)}
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="text-xs h-8"
              onClick={() => setShowCommonExpenses((v) => !v)}
            >
              {showCommonExpenses ? 'Hide Details' : `View Details (${commonExpensesList.length})`}
            </Button>
          </div>
        </div>

        {showCommonExpenses && (
          <div className="border-t border-slate-100">
            {isCommonExpensesLoading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : commonExpensesList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No common business expenses recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {commonExpensesList.map((tx: Transaction) => (
                  <div
                    key={tx._id}
                    className="p-3.5 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="danger" className="text-[10px] py-0.5 gap-1">
                          <ArrowUpRight className="w-3 h-3" />
                          Common Expense{tx.paymentMethod ? ` • ${tx.paymentMethod.replace('_', ' ')}` : ''}
                        </Badge>
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(tx.transactionDate)}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900">{tx.description}</p>
                      {tx.relatedEvent && (
                        <span className="text-[11px] text-slate-500 block">
                          Event: {tx.relatedEvent.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span className="font-mono font-bold text-sm text-rose-600">
                        -{formatINR(tx.amount)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs px-2"
                        onClick={() => setInspectTx(tx)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Overall Financial Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
            Total Collections
          </span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-black font-mono text-emerald-700 mt-1">
              {formatINR(summary.totalCollection)}
            </p>
          )}
          {summary.totalInvoiced > 0 && (
            <span className="text-[11px] text-emerald-800/80 block mt-0.5">
              Billed: {formatINR(summary.totalInvoiced)}
            </span>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 block">
            Total Expenses
          </span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-black font-mono text-rose-600 mt-1">
              {formatINR(summary.totalExpenses)}
            </p>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block">
            Net Profit
          </span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5 bg-slate-700" />
          ) : (
            <p
              className={`text-lg sm:text-xl font-black font-mono mt-1 ${
                summary.totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {summary.totalProfit < 0 ? '-' : ''}
              {formatINR(Math.abs(summary.totalProfit))}
            </p>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 block">
            Pending Dues
          </span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-black font-mono text-amber-800 mt-1">
              {formatINR(summary.totalDue)}
            </p>
          )}
        </div>
      </div>

      {/* 3. Search, Date Range & Due Filter */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="w-full lg:w-72">
          <Input
            placeholder="Search event, guest or venue..."
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 text-xs border-slate-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="From date"
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="To date"
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyWithDue((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              onlyWithDue
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Only With Due</span>
          </button>

          {(search || startDate || endDate || onlyWithDue) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStartDate('');
                setEndDate('');
                setOnlyWithDue(false);
              }}
              className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* 4. Error Banner */}
      {isError && (
        <Alert variant="error" title="Failed to load accounts summary">
          {(error as Error)?.message || 'An error occurred while fetching event accounts.'}
        </Alert>
      )}

      {/* 5. Event-Wise Accounts Breakdown */}
      {isLoading ? (
        <SkeletonTable rows={6} columns={6} />
      ) : filteredEvents.length === 0 && !showGeneralRow ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-2">
          <Calculator className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-800">No matching events found</p>
          <p className="text-xs text-slate-500">
            Try clearing your filters or create a new event to see its accounts here.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Event &amp; Date</th>
                    <th className="py-3 px-4 text-right">Collections / Billed</th>
                    <th className="py-3 px-4 text-right">Expenses</th>
                    <th className="py-3 px-4 text-right">Net Profit</th>
                    <th className="py-3 px-4 text-right">Due Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEvents.map((ev) => (
                    <tr key={ev.eventId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/bookings/${ev.eventId}`}
                          className="font-bold text-slate-900 hover:text-emerald-700 text-sm block"
                        >
                          {ev.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px]">
                            <CalendarDays className="w-3 h-3" />
                            {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          {ev.guestAddress && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-medium text-[11px] max-w-[200px]">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{ev.guestAddress}</span>
                            </span>
                          )}
                          {ev.guestName && (
                            <span className="text-[11px] text-slate-500">{ev.guestName}</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono">
                        <span className="font-bold text-emerald-700 text-sm block">
                          + {formatINR(ev.totalCollection)}
                        </span>
                        {ev.invoiceCount > 0 && (
                          <span className="text-[11px] text-slate-500">
                            Bill: {formatINR(ev.totalInvoiced)}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                        - {formatINR(ev.totalExpenses)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono">
                        <span
                          className={`font-black text-sm ${
                            ev.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {ev.profit >= 0 ? '+ ' : '- '}
                          {formatINR(Math.abs(ev.profit))}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono">
                        {ev.dueAmount > 0 ? (
                          <Badge variant="danger" className="font-bold">
                            Due: {formatINR(ev.dueAmount)}
                          </Badge>
                        ) : ev.invoiceCount > 0 ? (
                          <Badge variant="success">Paid</Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Link to={`/bookings/${ev.eventId}`}>
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {showGeneralRow && general && (
                    <tr className="bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 text-sm block">
                          General / Non-Event Entries
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Standalone income, expenses, or bills not linked to a specific event
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        <span className="font-bold text-emerald-700 text-sm block">
                          + {formatINR(general.totalCollection)}
                        </span>
                        {general.invoiceCount > 0 && (
                          <span className="text-[11px] text-slate-500">
                            Bill: {formatINR(general.totalInvoiced)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm">
                        - {formatINR(general.totalExpenses)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        <span
                          className={`font-black text-sm ${
                            general.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {general.profit >= 0 ? '+ ' : '- '}
                          {formatINR(Math.abs(general.profit))}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        {general.dueAmount > 0 ? (
                          <Badge variant="danger" className="font-bold">
                            Due: {formatINR(general.dueAmount)}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link to="/transactions">
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            Ledger
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3">
            {filteredEvents.map((ev) => (
              <div
                key={ev.eventId}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/bookings/${ev.eventId}`}
                      className="font-bold text-slate-900 text-sm hover:text-emerald-700"
                    >
                      {ev.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px]">
                        <CalendarDays className="w-3 h-3" />
                        {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {ev.dueAmount > 0 && (
                        <Badge variant="danger" className="text-[10px]">
                          Due: {formatINR(ev.dueAmount)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Link to={`/bookings/${ev.eventId}`}>
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2">
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs font-mono">
                  <div>
                    <span className="text-[10px] font-sans text-slate-500 block">Collections</span>
                    <span className="font-bold text-emerald-700">{formatINR(ev.totalCollection)}</span>
                    {ev.invoiceCount > 0 && (
                      <span className="text-[10px] font-sans text-slate-400 block">
                        Bill: {formatINR(ev.totalInvoiced)}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-sans text-slate-500 block">Expenses</span>
                    <span className="font-bold text-rose-600">{formatINR(ev.totalExpenses)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-sans text-slate-500 block">Profit</span>
                    <span
                      className={`font-black ${
                        ev.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {ev.profit >= 0 ? '+ ' : '- '}
                      {formatINR(Math.abs(ev.profit))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <TransactionDetailsModal
        transaction={inspectTx}
        isOpen={Boolean(inspectTx)}
        onClose={() => setInspectTx(null)}
      />
    </div>
  );
};


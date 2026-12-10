import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
  Search,
  Eye,
  RefreshCw,
  X,
  AlertCircle,
  Calendar,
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
    <div className="space-y-8">
      {/* 1. Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
              Accounts &amp; Profit Summary
            </h1>
            {isFetching && !isLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Collections, expenses, net profit, and pending dues across events and partners.
          </p>
        </div>
      </div>

      {/* 2. Key Financial Metrics Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">Total Collections</span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-semibold tabular-nums text-emerald-700 mt-1">
              {formatINR(summary.totalCollection)}
            </p>
          )}
          {summary.totalInvoiced > 0 && (
            <span className="text-xs text-slate-400 block mt-0.5 tabular-nums">
              Billed: {formatINR(summary.totalInvoiced)}
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">Total Expenses</span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-semibold tabular-nums text-rose-600 mt-1">
              {formatINR(summary.totalExpenses)}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">Net Profit</span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p
              className={`text-lg sm:text-xl font-semibold tabular-nums mt-1 ${
                summary.totalProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {summary.totalProfit < 0 ? '-' : ''}
              {formatINR(Math.abs(summary.totalProfit))}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">Pending Dues</span>
          {isLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p
              className={`text-lg sm:text-xl font-semibold tabular-nums mt-1 ${
                summary.totalDue > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatINR(summary.totalDue)}
            </p>
          )}
        </div>
      </div>

      {/* 3. Partners Overview (Compact Unified Strip) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Partner Balances</h2>
          {selectedPartnerId && (
            <button
              type="button"
              onClick={() => setSelectedPartnerId(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close details</span>
            </button>
          )}
        </div>

        {isPartnersLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 overflow-hidden">
            {partnerSummaries.map((p) => {
              const isSelected = p.partnerId === selectedPartnerId;
              return (
                <button
                  key={p.partnerId}
                  type="button"
                  onClick={() =>
                    setSelectedPartnerId((prev) => (prev === p.partnerId ? null : p.partnerId))
                  }
                  className={`text-left p-4 sm:p-5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-50' : 'bg-white hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-semibold text-slate-900 text-sm block">
                        {p.partnerName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {p.partnerPhone || 'Equal Partner'}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isSelected ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Details →'}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Cash Held</span>
                      <span className="font-medium tabular-nums text-emerald-700">
                        {formatINR(p.cashInHand ?? 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Joma</span>
                      <span className="font-medium tabular-nums text-slate-900">
                        {formatINR(p.totalContributions)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Khoroch</span>
                      <span className="font-medium tabular-nums text-rose-600">
                        {formatINR(p.totalPersonallyPaidExpenses)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Partner Details Panel */}
        {selectedPartnerSummary && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {selectedPartnerSummary.partnerName} — Account Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedPartnerSummary.transactionCount} recorded entries
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-slate-500 mr-1.5">Cash Held:</span>
                  <span className="font-semibold tabular-nums text-emerald-700">
                    {formatINR(selectedPartnerSummary.cashInHand ?? 0)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 mr-1.5">Joma:</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatINR(selectedPartnerSummary.totalContributions)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 mr-1.5">Khoroch:</span>
                  <span className="font-semibold tabular-nums text-rose-600">
                    {formatINR(selectedPartnerSummary.totalPersonallyPaidExpenses)}
                  </span>
                </div>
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
                    className="px-4 py-3 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-medium ${
                            tx.transactionType === 'BUSINESS_EXPENSE'
                              ? 'text-rose-600'
                              : tx.transactionType === 'BUSINESS_INCOME'
                              ? 'text-emerald-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {tx.transactionType === 'PARTNER_CONTRIBUTION'
                            ? 'Contribution'
                            : tx.transactionType === 'BUSINESS_INCOME'
                            ? 'Cash In'
                            : 'Expense'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">{formatDate(tx.transactionDate)}</span>
                      </div>
                      <p className="font-medium text-slate-900 text-sm">{tx.description}</p>
                      {tx.relatedEvent && (
                        <span className="text-xs text-slate-500 block">
                          Event: {tx.relatedEvent.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span
                        className={`font-semibold tabular-nums text-sm ${
                          tx.transactionType === 'BUSINESS_EXPENSE'
                            ? 'text-rose-600'
                            : tx.transactionType === 'BUSINESS_INCOME'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {tx.transactionType === 'BUSINESS_EXPENSE' ? '-' : '+'}
                        {formatINR(tx.amount)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs px-2.5"
                        onClick={() => setInspectTx(tx)}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Common Business Expenses Section */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Common Business Expenses</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paid directly from the Common Business Account (UPI, Bank, or Cheque)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-slate-500 mr-1.5">Common Expenses:</span>
              <span className="font-semibold tabular-nums text-rose-600">
                {formatINR(overallSummary?.commonAccountExpenses ?? 0)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 mr-1.5">Common Balance:</span>
              <span className="font-semibold tabular-nums text-slate-900">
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
          <div className="border-t border-slate-200">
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
                    className="px-4 py-3 hover:bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-slate-500">
                        <span className="font-medium text-rose-600">
                          {tx.paymentMethod ? tx.paymentMethod.replace('_', ' ') : 'Common Account'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>{formatDate(tx.transactionDate)}</span>
                      </div>
                      <p className="font-medium text-slate-900 text-sm">{tx.description}</p>
                      {tx.relatedEvent && (
                        <span className="text-xs text-slate-500 block">
                          Event: {tx.relatedEvent.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <span className="font-semibold tabular-nums text-sm text-rose-600">
                        -{formatINR(tx.amount)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs px-2.5"
                        onClick={() => setInspectTx(tx)}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. Event-Wise Breakdown & Filters */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="w-full lg:w-72">
            <Input
              placeholder="Search event, guest or venue..."
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 text-xs border-slate-200 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="From date"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="To date"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyWithDue((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                onlyWithDue
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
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
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {isError && (
          <Alert variant="error" title="Failed to load accounts summary">
            {(error as Error)?.message || 'An error occurred while fetching event accounts.'}
          </Alert>
        )}

        {isLoading ? (
          <SkeletonTable rows={6} columns={6} />
        ) : filteredEvents.length === 0 && !showGeneralRow ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-1.5">
            <Calculator className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-800">No matching events found</p>
            <p className="text-xs text-slate-500">
              Try clearing your filters or create a new event to see its accounts here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-medium text-slate-500">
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
                            className="font-medium text-slate-900 hover:text-emerald-700 text-sm block"
                          >
                            {ev.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                            <span>
                              {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                            {ev.guestName && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span>{ev.guestName}</span>
                              </>
                            )}
                            {ev.guestAddress && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="truncate max-w-[200px]">{ev.guestAddress}</span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <span className="font-medium text-emerald-700 text-sm block">
                            +{formatINR(ev.totalCollection)}
                          </span>
                          {ev.invoiceCount > 0 && (
                            <span className="text-xs text-slate-400">
                              Bill: {formatINR(ev.totalInvoiced)}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums font-medium text-rose-600 text-sm">
                          -{formatINR(ev.totalExpenses)}
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <span
                            className={`font-semibold text-sm ${
                              ev.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {ev.profit >= 0 ? '+' : '-'}
                            {formatINR(Math.abs(ev.profit))}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums text-xs">
                          {ev.dueAmount > 0 ? (
                            <span className="font-medium text-rose-600">
                              Due {formatINR(ev.dueAmount)}
                            </span>
                          ) : ev.invoiceCount > 0 ? (
                            <span className="font-medium text-emerald-700">Paid</span>
                          ) : (
                            <span className="text-slate-300">—</span>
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
                      <tr className="bg-slate-50/50">
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-900 text-sm block">
                            General / Non-Event Entries
                          </span>
                          <span className="text-xs text-slate-500">
                            Standalone income, expenses, or bills not linked to a specific event
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <span className="font-medium text-emerald-700 text-sm block">
                            +{formatINR(general.totalCollection)}
                          </span>
                          {general.invoiceCount > 0 && (
                            <span className="text-xs text-slate-400">
                              Bill: {formatINR(general.totalInvoiced)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-medium text-rose-600 text-sm">
                          -{formatINR(general.totalExpenses)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <span
                            className={`font-semibold text-sm ${
                              general.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {general.profit >= 0 ? '+' : '-'}
                            {formatINR(Math.abs(general.profit))}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-xs">
                          {general.dueAmount > 0 ? (
                            <span className="font-medium text-rose-600">
                              Due {formatINR(general.dueAmount)}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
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
                  className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/bookings/${ev.eventId}`}
                        className="font-semibold text-slate-900 text-sm hover:text-emerald-700"
                      >
                        {ev.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span>
                          {new Date(ev.eventDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {ev.dueAmount > 0 && (
                          <span className="font-medium text-rose-600">
                            · Due {formatINR(ev.dueAmount)}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link to={`/bookings/${ev.eventId}`}>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-2.5">
                        Details
                      </Button>
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500 block">Collections</span>
                      <span className="font-medium text-emerald-700">
                        {formatINR(ev.totalCollection)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Expenses</span>
                      <span className="font-medium text-rose-600">
                        {formatINR(ev.totalExpenses)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block">Profit</span>
                      <span
                        className={`font-semibold ${
                          ev.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {ev.profit >= 0 ? '+' : '-'}
                        {formatINR(Math.abs(ev.profit))}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <TransactionDetailsModal
        transaction={inspectTx}
        isOpen={Boolean(inspectTx)}
        onClose={() => setInspectTx(null)}
      />
    </div>
  );
};


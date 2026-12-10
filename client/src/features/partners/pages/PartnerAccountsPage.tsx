import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Paperclip,
  RefreshCw,
  Plus,
  Edit3,
  Lock,
} from 'lucide-react';
import { Transaction, TransactionAttachment } from '../../transactions/types/transaction.types';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { formatINR, formatDate } from '../../transactions/components/TransactionTable';
import { TransactionDetailsModal } from '../../transactions/components/TransactionDetailsModal';
import { AttachmentViewerModal } from '../../transactions/components/AttachmentViewerModal';
import { usePartnerSummaries, usePartnerDetails, useOverallSummary } from '../../accounts/hooks/useAccounts';
import { useAuth } from '../../auth/context/AuthContext';
import { EditMyProfileModal } from '../components/EditMyProfileModal';

export const PartnerAccountsPage: React.FC = () => {
  const { partner: currentPartner } = useAuth();
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [inspectTx, setInspectTx] = useState<Transaction | null>(null);
  const [inspectAttachment, setInspectAttachment] = useState<TransactionAttachment | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // 1. Fetch all 3 partners' financial summaries using centralized hook
  const {
    data: partnerSummaries = [],
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    error: summaryError,
    isFetching,
  } = usePartnerSummaries();

  // 1b. Fetch overall business financial summary (for Net Income)
  const { data: overallSummary, isLoading: isOverallLoading } = useOverallSummary();
  const businessNetIncome =
    (overallSummary?.totalBusinessIncome ?? 0) - (overallSummary?.totalBusinessExpenses ?? 0);
  // Set default selected partner once loaded
  React.useEffect(() => {
    if (partnerSummaries.length > 0 && !selectedPartnerId) {
      setSelectedPartnerId(partnerSummaries[0].partnerId);
    }
  }, [partnerSummaries, selectedPartnerId]);

  // 2. Fetch selected partner's detailed transaction history
  const {
    data: partnerDetails,
    isLoading: isDetailsLoading,
    isError: isDetailsError,
    error: detailsError,
  } = usePartnerDetails(selectedPartnerId || '');

  const selectedPartnerSummary = partnerSummaries.find(
    (p) => p.partnerId === selectedPartnerId
  );

  return (
    <div className="space-y-8">
      {/* 1. Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
              Partner Financial Accounts
            </h1>
            {isFetching && !isSummaryLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Balances are calculated automatically from verified ledger entries. Each partner can view all accounts and edit only their own profile.
          </p>
        </div>

        <Link to="/transactions/new">
          <Button
            size="md"
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Record Entry
          </Button>
        </Link>
      </div>

      {/* 2. Business Net Income Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Total Business Income
          </span>
          {isOverallLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-semibold tabular-nums text-emerald-700 mt-1">
              +{formatINR(overallSummary?.totalBusinessIncome ?? 0)}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Total Business Expenses
          </span>
          {isOverallLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p className="text-lg sm:text-xl font-semibold tabular-nums text-rose-600 mt-1">
              -{formatINR(overallSummary?.totalBusinessExpenses ?? 0)}
            </p>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Business Net Income
          </span>
          {isOverallLoading ? (
            <Skeleton className="h-7 w-28 mt-1.5" />
          ) : (
            <p
              className={`text-lg sm:text-xl font-semibold tabular-nums mt-1 ${
                businessNetIncome >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {businessNetIncome >= 0 ? '+' : '-'}
              {formatINR(Math.abs(businessNetIncome))}
            </p>
          )}
        </div>
      </div>

      {/* 3. Partner Accounts Comparison Grid */}
      {isSummaryLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
              <Skeleton className="h-5 w-32" />
              <div className="space-y-3 pt-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : isSummaryError ? (
        <Alert variant="error" title="Error loading partner accounts">
          {(summaryError as Error)?.message || 'Failed to retrieve partner summaries.'}
        </Alert>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {partnerSummaries.map((partner) => {
            const isSelected = partner.partnerId === selectedPartnerId;
            const isCurrentPartner = partner.partnerId === currentPartner?.id;
            return (
              <div
                key={partner.partnerId}
                onClick={() => setSelectedPartnerId(partner.partnerId)}
                className={`p-5 rounded-xl border cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-emerald-700 bg-white ring-1 ring-emerald-700/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-slate-900 text-sm">
                        {partner.partnerName}
                      </h3>
                      {isCurrentPartner && (
                        <span className="text-xs text-emerald-700 font-medium">(You)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {partner.partnerPhone || 'Equal Partner'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isCurrentPartner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditProfileOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                        title="Edit your own phone number or password"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Clean Financial Rows */}
                <div className="divide-y divide-slate-100 text-xs mt-1">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <span>Cash Held (Exact)</span>
                      <span title="Read-only: calculated automatically from ledger">
                        <Lock className="w-3 h-3 text-slate-400" />
                      </span>
                    </span>
                    <span className="tabular-nums font-semibold text-emerald-700 text-sm">
                      {formatINR(partner.cashInHand ?? 0)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-600">Total Contributed</span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatINR(partner.totalContributions)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-slate-600">Personally Paid</span>
                    <span className="tabular-nums font-medium text-rose-600">
                      {formatINR(partner.totalPersonallyPaidExpenses)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs flex items-center justify-between">
                  <span className="text-slate-400">
                    {partner.transactionCount} entries
                  </span>
                  <span
                    className={`font-medium ${
                      isSelected ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {isSelected ? 'Viewing log' : 'View log →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Detailed Transaction History for Selected Partner */}
      {selectedPartnerSummary && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Ledger History — {selectedPartnerSummary.partnerName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Capital contributions (joma), cash inflows, and personally paid expenses (khoroch).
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

          {isDetailsLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          ) : isDetailsError ? (
            <div className="p-6">
              <Alert variant="error" title="Error loading partner details">
                {(detailsError as Error)?.message || 'Failed to retrieve partner records.'}
              </Alert>
            </div>
          ) : !partnerDetails?.transactions || partnerDetails.transactions.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No contributions or personally paid expenses recorded yet for {selectedPartnerSummary.partnerName}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {partnerDetails.transactions.map((tx: Transaction) => (
                <div
                  key={tx._id}
                  className="px-5 py-3.5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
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

                      {tx.attachments && tx.attachments.length > 0 && (
                        <>
                          <span className="text-slate-300">·</span>
                          <button
                            onClick={() => setInspectAttachment(tx.attachments[0])}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-emerald-700 font-medium cursor-pointer"
                            title="Click to view receipt"
                          >
                            <Paperclip className="w-3 h-3" />
                            <span>{tx.attachments.length} receipt</span>
                          </button>
                        </>
                      )}
                    </div>

                    <p className="font-medium text-slate-900">{tx.description}</p>

                    {tx.relatedEvent && (
                      <div className="text-xs text-slate-500">
                        Event: {tx.relatedEvent.title}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="text-right">
                      <div
                        className={`tabular-nums font-semibold text-sm ${
                          tx.transactionType === 'BUSINESS_EXPENSE'
                            ? 'text-rose-600'
                            : tx.transactionType === 'BUSINESS_INCOME'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {tx.transactionType === 'BUSINESS_EXPENSE' ? '-' : '+'}
                        {formatINR(tx.amount)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Audit by {tx.createdByPartner?.name || 'Partner'}
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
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

      {/* Details & Attachment Modals */}
      <TransactionDetailsModal
        transaction={inspectTx}
        isOpen={Boolean(inspectTx)}
        onClose={() => setInspectTx(null)}
      />

      <AttachmentViewerModal
        attachment={inspectAttachment}
        isOpen={Boolean(inspectAttachment)}
        onClose={() => setInspectAttachment(null)}
      />

      <EditMyProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />
    </div>
  );
};

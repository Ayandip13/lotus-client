import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Landmark,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  Paperclip,
  RefreshCw,
  Eye,
  Plus,
  Edit3,
  Wallet,
  Lock,
  ArrowDownLeft,
} from 'lucide-react';
import { Transaction, TransactionAttachment } from '../../transactions/types/transaction.types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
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
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Partner Financial Accounts
            </h1>
            <Badge variant="success">Equal 3-Partner System</Badge>
            {isFetching && !isSummaryLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Track individual partner capital contributions, personally paid operational expenses, and audit histories.
          </p>
        </div>

        <Link to="/transactions/new">
          <Button size="md" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm text-xs" leftIcon={<Plus className="w-4 h-4" />}>
            Record Entry
          </Button>
        </Link>
      </div>

      {/* 2. Read-Only Transparency Notice */}
      <Alert variant="warning" title="Exact Partner Balances (Read-Only)">
        The system automatically calculates each partner's exact cash on hand, total money added, and personal expenses using verified records. Everyone can view all three partners' balances, but no one can edit another partner's account or contributions.
      </Alert>

      {/* 2b. Business Net Income Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
              Total Business Income
            </span>
            {isOverallLoading ? (
              <Skeleton className="h-6 w-28 mt-1" />
            ) : (
              <p className="text-lg font-extrabold font-mono text-emerald-700 mt-0.5">
                + {formatINR(overallSummary?.totalBusinessIncome ?? 0)}
              </p>
            )}
          </div>
        </div>

        <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 block">
              Total Business Expenses
            </span>
            {isOverallLoading ? (
              <Skeleton className="h-6 w-28 mt-1" />
            ) : (
              <p className="text-lg font-extrabold font-mono text-rose-600 mt-0.5">
                - {formatINR(overallSummary?.totalBusinessExpenses ?? 0)}
              </p>
            )}
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block">
              Business Net Income
            </span>
            {isOverallLoading ? (
              <Skeleton className="h-6 w-28 mt-1 bg-slate-700" />
            ) : (
              <p
                className={`text-xl font-black font-mono mt-0.5 ${
                  businessNetIncome >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {businessNetIncome >= 0 ? '+ ' : '- '}
                {formatINR(Math.abs(businessNetIncome))}
              </p>
            )}
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-lg bg-white/10 text-slate-200">
            Income - Expenses
          </span>
        </div>
      </div>

      {/* 3. Partner Cards Overview Grid */}
      {isSummaryLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-slate-50 rounded-lg space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <div className="p-3 bg-slate-50 rounded-lg space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-6 w-24" />
                </div>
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
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${isSelected
                    ? 'border-emerald-600 bg-white shadow-md ring-2 ring-emerald-500/10'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                  }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs ${isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                        }`}
                    >
                      {partner.partnerName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-slate-900 text-sm">{partner.partnerName}</h3>
                        {isCurrentPartner && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {partner.partnerPhone || 'Equal Partner'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isCurrentPartner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEditProfileOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                        title="Edit your own phone number or password"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                    {isSelected && (
                      <Badge variant="default" className="text-[10px]">
                        Selected
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/90">
                    <span className="text-emerald-900 font-semibold flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Cash Held (Exact):</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-extrabold text-emerald-700 text-sm">
                        {formatINR(partner.cashInHand ?? 0)}
                      </span>
                      <span title="Read-only: calculated automatically from ledger">
                        <Lock className="w-3 h-3 text-emerald-500" />
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50/50 border border-blue-100">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-blue-600" />
                      <span>Total Contributed:</span>
                    </span>
                    <span className="font-mono font-bold text-blue-700">
                      {formatINR(partner.totalContributions)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-lg bg-purple-50/50 border border-purple-100">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <ArrowUpRight className="w-3.5 h-3.5 text-purple-600" />
                      <span>Personally Paid:</span>
                    </span>
                    <span className="font-mono font-bold text-purple-700">
                      {formatINR(partner.totalPersonallyPaidExpenses)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>{partner.transactionCount} associated ledger entries</span>
                  <span className="font-medium text-blue-600">Click to view log →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Detailed Transaction History for Selected Partner */}
      {selectedPartnerSummary && (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-slate-700" />
                  <span>Ledger History for {selectedPartnerSummary.partnerName}</span>
                </CardTitle>
                <CardDescription>
                  All capital contributions (joma), cash inflows, and expenses (khoroch) for {selectedPartnerSummary.partnerName}.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" className="bg-emerald-600 text-white border-0 font-bold">
                  Cash in Hand: {formatINR(selectedPartnerSummary.cashInHand ?? 0)}
                </Badge>
                <Badge variant="default" className="bg-blue-600 text-white border-0">
                  Joma (Contributed): {formatINR(selectedPartnerSummary.totalContributions)}
                </Badge>
                <Badge variant="outline" className="border-rose-200 text-rose-700 bg-rose-50/50">
                  Khoroch (Spent): {formatINR(selectedPartnerSummary.totalPersonallyPaidExpenses)}
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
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
                    className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {tx.transactionType === 'PARTNER_CONTRIBUTION' ? (
                          <Badge variant="default" className="gap-1 text-[11px] py-0.5 bg-blue-600 text-white border-0">
                            <Landmark className="w-3 h-3" />
                            Contribution
                          </Badge>
                        ) : tx.transactionType === 'BUSINESS_INCOME' ? (
                          <Badge variant="success" className="gap-1 text-[11px] py-0.5">
                            <ArrowDownLeft className="w-3 h-3" />
                            Cash In (Income)
                          </Badge>
                        ) : (
                          <Badge variant="danger" className="gap-1 text-[11px] py-0.5">
                            <ArrowUpRight className="w-3 h-3" />
                            Expense
                          </Badge>
                        )}

                        <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(tx.transactionDate)}</span>
                        </span>

                        {tx.attachments && tx.attachments.length > 0 && (
                          <button
                            onClick={() => setInspectAttachment(tx.attachments[0])}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200"
                            title="Click to view receipt"
                          >
                            <Paperclip className="w-3 h-3" />
                            <span>{tx.attachments.length} receipt</span>
                          </button>
                        )}
                      </div>

                      <p className="font-semibold text-slate-900">{tx.description}</p>

                      {tx.relatedEvent && (
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <CalendarDays className="w-3 h-3 text-slate-400" />
                          <span>Associated Catering Event: {tx.relatedEvent.title}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="text-right">
                        <div
                          className={`font-mono font-bold text-base ${
                            tx.transactionType === 'PARTNER_CONTRIBUTION'
                              ? 'text-blue-600'
                              : tx.transactionType === 'BUSINESS_INCOME'
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {tx.transactionType === 'PARTNER_CONTRIBUTION' || tx.transactionType === 'BUSINESS_INCOME'
                            ? '+'
                            : '-'}
                          {formatINR(tx.amount)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Audit by {tx.createdByPartner?.name || 'Partner'}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setInspectTx(tx)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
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

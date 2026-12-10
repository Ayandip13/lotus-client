import React from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  Edit3,
  Trash2,
  Paperclip,
} from 'lucide-react';
import { Transaction } from '../types/transaction.types';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableEmptyState,
} from '../../../components/ui/Table';
import { isPastDate, isFutureDate } from '../../../lib/utils';
import { useAuth } from '../../auth/context/AuthContext';

interface TransactionTableProps {
  transactions: Transaction[];
  onViewClick: (transaction: Transaction) => void;
  onDeleteClick: (transaction: Transaction) => void;
  onAttachmentClick: (transaction: Transaction) => void;
}

export const formatINR = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateString: string): string => {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  onViewClick,
  onDeleteClick,
  onAttachmentClick,
}) => {
  const { partner: currentPartner } = useAuth();
  const renderTypeBadge = (type: Transaction['transactionType']) => {
    switch (type) {
      case 'BUSINESS_INCOME':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Income
          </span>
        );
      case 'PARTNER_CONTRIBUTION':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
            Contribution
          </span>
        );
      case 'BUSINESS_EXPENSE':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Expense
          </span>
        );
      default:
        return <span className="text-xs text-slate-600">{type}</span>;
    }
  };

  const renderPaymentSource = (tx: Transaction) => {
    if (tx.transactionType === 'PARTNER_CONTRIBUTION') {
      return (
        <span className="text-xs font-medium text-slate-700">
          {tx.partner?.name || 'Partner'}
        </span>
      );
    }

    const methodLabels: Record<string, string> = {
      CASH: 'Cash',
      UPI: 'UPI',
      BANK_TRANSFER: 'Bank Transfer',
      CHEQUE: 'Cheque',
    };

    if (tx.transactionType === 'BUSINESS_EXPENSE') {
      const methodLabel = tx.paymentMethod ? ` · ${methodLabels[tx.paymentMethod] || tx.paymentMethod}` : '';
      if (tx.paymentSource === 'PARTNER_PERSONAL') {
        return (
          <div className="text-xs">
            <span className="font-medium text-slate-800 block truncate max-w-[150px]">
              {tx.partner?.name || 'Partner'}
            </span>
            <span className="text-[11px] text-slate-500">
              Personal{methodLabel}
            </span>
          </div>
        );
      }
      return (
        <span className="text-xs text-slate-600">
          Common{methodLabel || ' Account'}
        </span>
      );
    }

    // BUSINESS_INCOME
    return (
      <span className="text-xs text-slate-600">
        {tx.paymentMethod ? methodLabels[tx.paymentMethod] || tx.paymentMethod : 'Common Account'}
      </span>
    );
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[14%]">Date</TableHead>
          <TableHead className="w-[14%]">Type</TableHead>
          <TableHead className="w-[28%]">Description & Event</TableHead>
          <TableHead className="w-[14%]">Payment Source</TableHead>
          <TableHead className="w-[14%] text-right">Amount</TableHead>
          <TableHead className="w-[8%] text-center">Receipt</TableHead>
          <TableHead className="w-[8%] text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.length === 0 ? (
          <TableEmptyState message="No financial transactions match your filter criteria." colSpan={7} />
        ) : (
          transactions.map((tx) => (
            <TableRow key={tx._id} className="group">
              {/* 1. Date */}
              <TableCell>
                <div className="flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
                  <span>{formatDate(tx.transactionDate)}</span>
                  {isFutureDate(tx.transactionDate) && (
                    <span className="text-[11px] font-medium text-slate-500">
                      (Future)
                    </span>
                  )}
                </div>
              </TableCell>

              {/* 2. Type */}
              <TableCell>{renderTypeBadge(tx.transactionType)}</TableCell>

              {/* 3. Description & Event */}
              <TableCell>
                <div>
                  <button
                    onClick={() => onViewClick(tx)}
                    className="font-medium text-slate-900 hover:text-emerald-700 transition-colors text-left line-clamp-1 text-sm cursor-pointer"
                  >
                    {tx.description}
                  </button>
                  {tx.relatedEvent && (
                    <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">
                      Event: {tx.relatedEvent.title}
                    </div>
                  )}
                </div>
              </TableCell>

              {/* 4. Payment Source */}
              <TableCell>{renderPaymentSource(tx)}</TableCell>

              {/* 5. Amount */}
              <TableCell className="text-right">
                <span
                  className={`font-semibold tabular-nums text-sm ${
                    tx.transactionType === 'BUSINESS_INCOME'
                      ? 'text-emerald-700'
                      : tx.transactionType === 'PARTNER_CONTRIBUTION'
                      ? 'text-slate-900'
                      : 'text-rose-600'
                  }`}
                >
                  {tx.transactionType === 'BUSINESS_EXPENSE'
                    ? `-${formatINR(tx.amount)}`
                    : `+${formatINR(tx.amount)}`}
                </span>
              </TableCell>

              {/* 6. Attachments */}
              <TableCell className="text-center">
                {tx.attachments && tx.attachments.length > 0 ? (
                  <button
                    onClick={() => onAttachmentClick(tx)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-emerald-700 transition-colors cursor-pointer"
                    title={`View ${tx.attachments.length} attached receipt(s)`}
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{tx.attachments.length}</span>
                  </button>
                ) : (
                  <span className="text-slate-300 text-xs">—</span>
                )}
              </TableCell>

              {/* 7. Actions */}
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => onViewClick(tx)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    title="View Transaction Details"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="sr-only">View</span>
                  </button>

                  {tx.partner?._id && tx.partner._id !== currentPartner?.id ? (
                    <button
                      type="button"
                      disabled
                      className="p-1.5 text-slate-300 rounded-md opacity-40 cursor-not-allowed"
                      title="Only the owning partner can edit this record"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span className="sr-only">Edit disabled</span>
                    </button>
                  ) : (
                    <Link
                      to={`/transactions/${tx._id}/edit`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                      title="Edit Transaction"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span className="sr-only">Edit</span>
                    </Link>
                  )}

                  <button
                    onClick={() => onDeleteClick(tx)}
                    disabled={isPastDate(tx.transactionDate)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-400"
                    title={isPastDate(tx.transactionDate) ? 'Past transaction records cannot be deleted' : 'Delete Transaction'}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="sr-only">Delete</span>
                  </button>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
};

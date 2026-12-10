import mongoose, { Types } from 'mongoose';
import { Transaction } from '../transactions/transaction.model';
import { Partner } from '../partners/partner.model';
import { CashMovement } from '../cashCustody/cashCustody.model';
import { Event } from '../events/event.model';
import { Invoice } from '../invoices/invoice.model';

export interface FinancialSummaryResult {
  totalBusinessIncome: number;
  totalBusinessExpenses: number;
  totalPartnerContributions: number;
  commonBusinessBalance: number;
  commonAccountExpenses: number;
  partnerPersonallyPaidExpenses: number;
  currency: string;
}

export interface PartnerFinancialSummary {
  partnerId: string;
  partnerName: string;
  partnerEmail?: string;
  partnerPhone?: string;
  totalContributions: number;
  totalPersonallyPaidExpenses: number;
  cashInHand: number;
  transactionCount: number;
}

export interface DateWiseFinancialResult {
  targetDate: string; // YYYY-MM-DD
  totalTransactions: number;
  totalExpenses: number;
  commonAccountExpenses: number;
  partnerPaidExpenses: number;
  totalIncome: number;
  totalContributions: number;
  transactions: any[];
}

export class AccountService {
  /**
   * Calculates overall business financial overview from the centralized ledger.
   * All sums use integer paise to eliminate floating-point precision inaccuracies.
   */
  async getOverallFinancialSummary(startDate?: string, endDate?: string): Promise<FinancialSummaryResult> {
    const matchFilter: Record<string, any> = { isDeleted: false };

    if (startDate || endDate) {
      matchFilter.transactionDate = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        matchFilter.transactionDate.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchFilter.transactionDate.$lte = end;
      }
    }

    const aggregation = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          // 1. Business Income (excludes partner contributions)
          incomePaise: {
            $sum: {
              $cond: [{ $eq: ['$transactionType', 'BUSINESS_INCOME'] }, '$amountPaise', 0],
            },
          },
          // 2. Partner Contributions (funds injected into common business, not revenue)
          contributionsPaise: {
            $sum: {
              $cond: [{ $eq: ['$transactionType', 'PARTNER_CONTRIBUTION'] }, '$amountPaise', 0],
            },
          },
          // 3. Expenses paid using Common Business funds
          commonExpensesPaise: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$transactionType', 'BUSINESS_EXPENSE'] },
                    { $eq: ['$paymentSource', 'COMMON_BUSINESS'] },
                  ],
                },
                '$amountPaise',
                0,
              ],
            },
          },
          // 4. Expenses personally paid by a partner (not deducted from common business cash)
          partnerPaidExpensesPaise: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$transactionType', 'BUSINESS_EXPENSE'] },
                    { $eq: ['$paymentSource', 'PARTNER_PERSONAL'] },
                  ],
                },
                '$amountPaise',
                0,
              ],
            },
          },
        },
      },
    ]);

    const stats = aggregation[0] || {
      incomePaise: 0,
      contributionsPaise: 0,
      commonExpensesPaise: 0,
      partnerPaidExpensesPaise: 0,
    };

    const incomePaise = stats.incomePaise || 0;
    const contributionsPaise = stats.contributionsPaise || 0;
    const commonExpensesPaise = stats.commonExpensesPaise || 0;
    const partnerPaidExpensesPaise = stats.partnerPaidExpensesPaise || 0;

    // Total Business Expenses includes both payment sources
    const totalExpensesPaise = commonExpensesPaise + partnerPaidExpensesPaise;

    // Common Business Balance = Income + Partner Contributions - Common Account Expenses
    const commonBusinessBalancePaise = incomePaise + contributionsPaise - commonExpensesPaise;

    return {
      totalBusinessIncome: incomePaise / 100,
      totalBusinessExpenses: totalExpensesPaise / 100,
      totalPartnerContributions: contributionsPaise / 100,
      commonBusinessBalance: commonBusinessBalancePaise / 100,
      commonAccountExpenses: commonExpensesPaise / 100,
      partnerPersonallyPaidExpenses: partnerPaidExpensesPaise / 100,
      currency: 'INR',
    };
  }

  /**
   * Computes partner-wise financial aggregates for all three partners.
   */
  async getPartnerWiseSummaries(): Promise<PartnerFinancialSummary[]> {
    const partners = await Partner.find({ status: 'ACTIVE' }).sort({ createdAt: 1 }).lean();

    const partnerSummaries: PartnerFinancialSummary[] = [];

    for (const p of partners) {
      const partnerId = p._id as Types.ObjectId;

      const agg = await Transaction.aggregate([
        {
          $match: {
            isDeleted: false,
            partner: partnerId,
          },
        },
        {
          $group: {
            _id: null,
            totalContributionsPaise: {
              $sum: {
                $cond: [{ $eq: ['$transactionType', 'PARTNER_CONTRIBUTION'] }, '$amountPaise', 0],
              },
            },
            totalPersonallyPaidPaise: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$transactionType', 'BUSINESS_EXPENSE'] },
                      { $eq: ['$paymentSource', 'PARTNER_PERSONAL'] },
                    ],
                  },
                  '$amountPaise',
                  0,
                ],
              },
            },
            count: { $sum: 1 },
          },
        },
      ]);

      const data = agg[0] || { totalContributionsPaise: 0, totalPersonallyPaidPaise: 0, count: 0 };

      const [incomingCashAgg, outgoingCashAgg] = await Promise.all([
        CashMovement.aggregate([
          {
            $match: {
              isDeleted: false,
              toPartner: partnerId,
              movementType: {
                $in: ['CASH_INCOME_ASSIGNED', 'PARTNER_HANDOVER', 'BANK_WITHDRAWAL', 'OPENING_BALANCE'],
              },
            },
          },
          { $group: { _id: null, total: { $sum: '$amountPaise' } } },
        ]),
        CashMovement.aggregate([
          {
            $match: {
              isDeleted: false,
              fromPartner: partnerId,
              movementType: {
                $in: ['PARTNER_HANDOVER', 'BANK_DEPOSIT', 'CASH_EXPENSE'],
              },
            },
          },
          { $group: { _id: null, total: { $sum: '$amountPaise' } } },
        ]),
      ]);

      const cashInHandPaise = (incomingCashAgg[0]?.total || 0) - (outgoingCashAgg[0]?.total || 0);

      partnerSummaries.push({
        partnerId: partnerId.toString(),
        partnerName: p.name,
        partnerEmail: p.email,
        partnerPhone: p.phone,
        totalContributions: (data.totalContributionsPaise || 0) / 100,
        totalPersonallyPaidExpenses: (data.totalPersonallyPaidPaise || 0) / 100,
        cashInHand: cashInHandPaise / 100,
        transactionCount: data.count || 0,
      });
    }

    return partnerSummaries;
  }

  /**
   * Retrieves individual partner's financial history and linked transactions.
   */
  async getPartnerFinancialDetails(partnerId: string) {
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new Error('Invalid partner ID format');
    }

    const partnerDoc = await Partner.findById(partnerId);
    if (!partnerDoc) {
      throw new Error('Partner not found');
    }

    const transactions = await Transaction.find({
      isDeleted: false,
      partner: new Types.ObjectId(partnerId),
    })
      .sort({ transactionDate: -1 })
      .populate([
        { path: 'partner', select: 'name email phone' },
        { path: 'relatedEvent', select: 'title eventDate guestName' },
        { path: 'createdByPartner', select: 'name' },
      ])
      .lean();

    let contributionsPaise = 0;
    let personalExpensesPaise = 0;

    for (const tx of transactions) {
      if (tx.transactionType === 'PARTNER_CONTRIBUTION') {
        contributionsPaise += tx.amountPaise;
      } else if (tx.transactionType === 'BUSINESS_EXPENSE' && tx.paymentSource === 'PARTNER_PERSONAL') {
        personalExpensesPaise += tx.amountPaise;
      }
    }

    return {
      partner: {
        id: partnerDoc._id,
        name: partnerDoc.name,
        email: partnerDoc.email,
        phone: partnerDoc.phone,
        status: partnerDoc.status,
      },
      summary: {
        totalContributions: contributionsPaise / 100,
        totalPersonallyPaidExpenses: personalExpensesPaise / 100,
        transactionCount: transactions.length,
      },
      transactions,
    };
  }

  /**
   * Retrieves date-specific transactions and expenses for the specified calendar date.
   */
  async getDateWiseFinancialHistory(dateString: string): Promise<DateWiseFinancialResult> {
    const cleanDateStr = dateString.split('T')[0];
    const parts = cleanDateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) {
      throw new Error('Invalid date string format. Use YYYY-MM-DD');
    }
    const [year, month, day] = parts;

    // Boundary covering Asia/Kolkata timezone (UTC+5:30) and UTC for the target calendar date
    const utcMidnight = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const startOfIstDay = new Date(utcMidnight.getTime() - 5.5 * 3600 * 1000);
    const endOfUtcDay = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));

    const transactions = await Transaction.find({
      isDeleted: false,
      transactionDate: { $gte: startOfIstDay, $lte: endOfUtcDay },
    })
      .sort({ createdAt: -1 })
      .populate([
        { path: 'partner', select: 'name email phone' },
        { path: 'relatedEvent', select: 'title eventDate guestName guestPhone' },
        { path: 'createdByPartner', select: 'name' },
      ])
      .lean();

    let totalExpensesPaise = 0;
    let commonExpensesPaise = 0;
    let partnerPaidExpensesPaise = 0;
    let incomePaise = 0;
    let contributionsPaise = 0;

    for (const tx of transactions) {
      if (tx.transactionType === 'BUSINESS_EXPENSE') {
        totalExpensesPaise += tx.amountPaise;
        if (tx.paymentSource === 'COMMON_BUSINESS') {
          commonExpensesPaise += tx.amountPaise;
        } else if (tx.paymentSource === 'PARTNER_PERSONAL') {
          partnerPaidExpensesPaise += tx.amountPaise;
        }
      } else if (tx.transactionType === 'BUSINESS_INCOME') {
        incomePaise += tx.amountPaise;
      } else if (tx.transactionType === 'PARTNER_CONTRIBUTION') {
        contributionsPaise += tx.amountPaise;
      }
    }

    return {
      targetDate: cleanDateStr,
      totalTransactions: transactions.length,
      totalExpenses: totalExpensesPaise / 100,
      commonAccountExpenses: commonExpensesPaise / 100,
      partnerPaidExpenses: partnerPaidExpensesPaise / 100,
      totalIncome: incomePaise / 100,
      totalContributions: contributionsPaise / 100,
      transactions,
    };
  }

  /**
   * Computes per-event (+ / - / profit / bill / due) and overall Accounts summary.
   */
  async getEventsAccountsSummary(startDate?: string, endDate?: string) {
    const eventFilter: Record<string, any> = { isDeleted: false };
    if (startDate || endDate) {
      eventFilter.eventDate = {};
      if (startDate) {
        const s = new Date(startDate);
        s.setHours(0, 0, 0, 0);
        eventFilter.eventDate.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        eventFilter.eventDate.$lte = e;
      }
    }

    const [events, txAgg, invAgg] = await Promise.all([
      Event.find(eventFilter).sort({ eventDate: -1 }).lean(),
      Transaction.aggregate([
        {
          $match: {
            isDeleted: false,
            transactionType: { $in: ['BUSINESS_INCOME', 'BUSINESS_EXPENSE'] },
          },
        },
        {
          $group: {
            _id: {
              eventId: '$relatedEvent',
              type: '$transactionType',
            },
            totalPaise: { $sum: '$amountPaise' },
            count: { $sum: 1 },
          },
        },
      ]),
      Invoice.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: '$relatedEvent',
            invoicedPaise: { $sum: '$grandTotalPaise' },
            duePaise: { $sum: '$remainingDuePaise' },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const activeEventIds = new Set(events.map((ev: any) => ev._id.toString()));
    const includeGeneral = !startDate && !endDate;

    const txMap: Record<string, { collectionPaise: number; expensePaise: number }> = {};
    let generalCollectionPaise = 0;
    let generalExpensePaise = 0;

    for (const row of txAgg) {
      const evId = row._id.eventId ? row._id.eventId.toString() : null;
      if (!evId || (includeGeneral && !activeEventIds.has(evId))) {
        if (row._id.type === 'BUSINESS_INCOME') generalCollectionPaise += row.totalPaise || 0;
        if (row._id.type === 'BUSINESS_EXPENSE') generalExpensePaise += row.totalPaise || 0;
        continue;
      }
      if (!txMap[evId]) txMap[evId] = { collectionPaise: 0, expensePaise: 0 };
      if (row._id.type === 'BUSINESS_INCOME') txMap[evId].collectionPaise += row.totalPaise || 0;
      if (row._id.type === 'BUSINESS_EXPENSE') txMap[evId].expensePaise += row.totalPaise || 0;
    }

    const invMap: Record<string, { invoicedPaise: number; duePaise: number; invoiceCount: number }> = {};
    let generalInvoicedPaise = 0;
    let generalDuePaise = 0;
    let generalInvoiceCount = 0;

    for (const row of invAgg) {
      const evId = row._id ? row._id.toString() : null;
      if (!evId || (includeGeneral && !activeEventIds.has(evId))) {
        generalInvoicedPaise += row.invoicedPaise || 0;
        generalDuePaise += row.duePaise || 0;
        generalInvoiceCount += row.invoiceCount || 0;
        continue;
      }
      invMap[evId] = {
        invoicedPaise: row.invoicedPaise || 0,
        duePaise: row.duePaise || 0,
        invoiceCount: row.invoiceCount || 0,
      };
    }

    let sumCollectionPaise = 0;
    let sumExpensePaise = 0;
    let sumInvoicedPaise = 0;
    let sumDuePaise = 0;

    const eventRows = events.map((ev: any) => {
      const evId = ev._id.toString();
      const t = txMap[evId] || { collectionPaise: 0, expensePaise: 0 };
      const inv = invMap[evId] || { invoicedPaise: 0, duePaise: 0, invoiceCount: 0 };

      sumCollectionPaise += t.collectionPaise;
      sumExpensePaise += t.expensePaise;
      sumInvoicedPaise += inv.invoicedPaise;
      sumDuePaise += inv.duePaise;

      const profitPaise = t.collectionPaise - t.expensePaise;

      return {
        eventId: evId,
        title: ev.title,
        eventDate: ev.eventDate,
        guestName: ev.guestName,
        guestPhone: ev.guestPhone,
        guestAddress: ev.guestAddress,
        totalInvoiced: inv.invoicedPaise / 100,
        invoiceCount: inv.invoiceCount,
        totalCollection: t.collectionPaise / 100,
        totalExpenses: t.expensePaise / 100,
        profit: profitPaise / 100,
        dueAmount: inv.duePaise / 100,
      };
    });

    // If no date filter is active, include general (non-event & archived-event) in overall totals
    const totalCollectionPaise = sumCollectionPaise + (includeGeneral ? generalCollectionPaise : 0);
    const totalExpensePaise = sumExpensePaise + (includeGeneral ? generalExpensePaise : 0);
    const totalInvoicedPaise = sumInvoicedPaise + (includeGeneral ? generalInvoicedPaise : 0);
    const totalDuePaise = sumDuePaise + (includeGeneral ? generalDuePaise : 0);

    return {
      summary: {
        totalCollection: totalCollectionPaise / 100,
        totalExpenses: totalExpensePaise / 100,
        totalProfit: (totalCollectionPaise - totalExpensePaise) / 100,
        totalInvoiced: totalInvoicedPaise / 100,
        totalDue: totalDuePaise / 100,
      },
      general: {
        totalCollection: generalCollectionPaise / 100,
        totalExpenses: generalExpensePaise / 100,
        profit: (generalCollectionPaise - generalExpensePaise) / 100,
        totalInvoiced: generalInvoicedPaise / 100,
        dueAmount: generalDuePaise / 100,
        invoiceCount: generalInvoiceCount,
      },
      events: eventRows,
    };
  }
}

export const accountService = new AccountService();

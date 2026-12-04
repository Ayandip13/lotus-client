import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  CalendarDays,
  RefreshCw,
  Clock,
  History,
  X,
  AlertCircle,
  Eye,
  MapPin,
  CreditCard,
} from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { useCustomerDues } from '../../dues/hooks/useDues';
import { BookingEvent } from '../types/booking.types';
import { BookingTable } from '../components/BookingTable';
import { BookingCard } from '../components/BookingCard';
import { DeleteBookingModal } from '../components/DeleteBookingModal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Alert } from '../../../components/ui/Alert';
import { SkeletonTable } from '../../../components/ui/Skeleton';
import { cn } from '../../../lib/utils';

export const BookingListPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST' | 'ALL' | 'DUES'>('UPCOMING');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [deletingBooking, setDeletingBooking] = useState<BookingEvent | null>(null);

  // Debounce search input
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch bookings using TanStack Query
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.events.list({ page, search: debouncedSearch }),
    queryFn: () =>
      bookingService.getBookings({
        page,
        limit: 50,
        search: debouncedSearch,
        sortBy: 'eventDate',
        sortOrder: 'desc',
      }),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => bookingService.deleteBooking(id),
    onSuccess: () => {
      setDeletingBooking(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
    },
  });

  const handleDeleteConfirm = async () => {
    if (!deletingBooking) return;
    await deleteMutation.mutateAsync(deletingBooking._id);
  };

  const allBookings = data?.items || [];

  // Filter into Upcoming vs Past based on today's start of day
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const { upcomingBookings, pastBookings } = useMemo(() => {
    const upcoming: BookingEvent[] = [];
    const past: BookingEvent[] = [];

    allBookings.forEach((b) => {
      const eventTime = new Date(b.eventDate).getTime();
      if (eventTime >= today) {
        upcoming.push(b);
      } else {
        past.push(b);
      }
    });

    // Upcoming sorted nearest first
    upcoming.sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
    // Past sorted newest first
    past.sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime());

    return { upcomingBookings: upcoming, pastBookings: past };
  }, [allBookings, today]);

  // Fetch customer dues for the Due List tab
  const { data: customerDuesData, isLoading: isDuesLoading } = useCustomerDues();

  // Group pending dues by event ID
  const { eventDueMap, dueEventsCount, totalDueAmount, standaloneDues } = useMemo(() => {
    const duesList = customerDuesData?.dues || [];
    const map: Record<string, { totalDue: number; invoices: any[] }> = {};
    const standalone: any[] = [];
    let total = 0;

    duesList.forEach((d: any) => {
      total += d.remainingDue || 0;
      const evId = typeof d.relatedEvent === 'object' ? d.relatedEvent?._id : d.relatedEvent;
      if (evId) {
        if (!map[evId]) {
          map[evId] = { totalDue: 0, invoices: [] };
        }
        map[evId].totalDue += d.remainingDue || 0;
        map[evId].invoices.push(d);
      } else {
        standalone.push(d);
      }
    });

    return {
      eventDueMap: map,
      dueEventsCount: Object.keys(map).length + standalone.length,
      totalDueAmount: total,
      standaloneDues: standalone,
    };
  }, [customerDuesData]);

  // Current list depending on activeTab & date range filter
  const displayedBookings = useMemo(() => {
    const baseList =
      activeTab === 'UPCOMING'
        ? upcomingBookings
        : activeTab === 'PAST'
        ? pastBookings
        : activeTab === 'DUES'
        ? allBookings.filter((b) => (eventDueMap[b._id]?.totalDue || 0) > 0)
        : allBookings;

    if (!startDate && !endDate) return baseList;

    const startMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endMs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;

    return baseList.filter((b) => {
      const evMs = new Date(b.eventDate).getTime();
      if (startMs !== null && evMs < startMs) return false;
      if (endMs !== null && evMs > endMs) return false;
      return true;
    });
  }, [activeTab, upcomingBookings, pastBookings, allBookings, eventDueMap, startDate, endDate]);

  return (
    <div className="space-y-5">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Booking & Events
            </h1>
            {isFetching && !isLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Create and manage catering assignments, client contact details, and dates.
          </p>
        </div>

        <Link to="/bookings/new">
          <Button
            leftIcon={<Plus className="w-4 h-4" />}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
          >
            New Event
          </Button>
        </Link>
      </div>

      {/* 2. Khatabook-Style Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Simple Tab Switcher */}
        <div className="inline-flex p-1 bg-slate-100/90 rounded-xl text-xs font-semibold select-none self-start">
          <button
            type="button"
            onClick={() => setActiveTab('UPCOMING')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              activeTab === 'UPCOMING'
                ? 'bg-white text-emerald-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Upcoming ({upcomingBookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PAST')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              activeTab === 'PAST'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span>Past Events ({pastBookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              activeTab === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <span>All ({allBookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DUES')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer',
              activeTab === 'DUES'
                ? 'bg-white text-rose-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Due List ({dueEventsCount})</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Input
            placeholder="Search event, guest or phone..."
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-slate-200 h-9 text-xs"
          />
        </div>
      </div>

      {/* 2b. Date Range Filter Bar */}
      <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-slate-600 font-semibold shrink-0">
            <CalendarDays className="w-3.5 h-3.5 text-emerald-600" />
            <span>Filter by Date:</span>
          </div>
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="From date"
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="To date"
              className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold text-xs shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear Dates</span>
          </button>
        )}
      </div>

      {/* 3. Error Banner */}
      {isError && (
        <Alert variant="error" title="Failed to Load Bookings">
          <div>{error instanceof Error ? error.message : 'An error occurred while communicating with the server.'}</div>
          <div className="mt-2">
            <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs h-7">
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {/* 4. Loading Skeleton */}
      {isLoading || (activeTab === 'DUES' && isDuesLoading) ? (
        <SkeletonTable rows={6} columns={5} />
      ) : activeTab === 'DUES' ? (
        /* 5b. Due List View */
        <div className="space-y-4">
          <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 block">
                Total Pending Event &amp; Customer Dues
              </span>
              <p className="text-xl font-black font-mono text-rose-700 mt-0.5">
                ₹{totalDueAmount.toLocaleString()}
              </p>
            </div>
            <span className="text-xs font-medium text-rose-700">
              {dueEventsCount} pending {dueEventsCount === 1 ? 'record' : 'records'}
            </span>
          </div>

          {displayedBookings.length === 0 && standaloneDues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900">No pending dues found!</p>
              <p className="text-xs text-slate-500">All customer invoices are fully settled.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
              {displayedBookings.map((booking) => {
                const dueInfo = eventDueMap[booking._id];
                return (
                  <div
                    key={booking._id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                  >
                    <div className="space-y-1">
                      <Link
                        to={`/bookings/${booking._id}`}
                        className="font-bold text-slate-900 hover:text-emerald-700 text-sm"
                      >
                        {booking.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                          <CalendarDays className="w-3 h-3" />
                          {new Date(booking.eventDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {booking.guestAddress && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                            <MapPin className="w-3 h-3" />
                            {booking.guestAddress}
                          </span>
                        )}
                        <span className="text-slate-500">
                          {booking.guestName} {booking.guestPhone ? `• ${booking.guestPhone}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-bold uppercase text-rose-600 block">
                          Remaining Due ({dueInfo?.invoices.length || 1} bill)
                        </span>
                        <span className="text-base font-black font-mono text-rose-600">
                          ₹{(dueInfo?.totalDue || 0).toLocaleString()}
                        </span>
                      </div>
                      <Link to={`/bookings/${booking._id}`}>
                        <Button size="sm" variant="outline" className="text-xs gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          View / Collect
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}

              {standaloneDues.map((due: any) => (
                <div
                  key={due.invoiceId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                >
                  <div className="space-y-1">
                    <Link
                      to={`/invoices/${due.invoiceId}`}
                      className="font-bold text-slate-900 hover:text-emerald-700 text-sm"
                    >
                      {due.customerName || 'Customer'} • {due.invoiceNumber}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Standalone Bill {due.customerPhone ? `• ${due.customerPhone}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] font-bold uppercase text-rose-600 block">
                        Remaining Due
                      </span>
                      <span className="text-base font-black font-mono text-rose-600">
                        ₹{(due.remainingDue || 0).toLocaleString()}
                      </span>
                    </div>
                    <Link to={`/invoices/${due.invoiceId}`}>
                      <Button size="sm" variant="outline" className="text-xs gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                        Collect
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : displayedBookings.length === 0 ? (
        /* 5. Empty State */
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {debouncedSearch
                ? 'No matching events found'
                : activeTab === 'UPCOMING'
                ? 'No upcoming catering events scheduled'
                : activeTab === 'PAST'
                ? 'No past completed events found'
                : 'No catering events yet'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              {debouncedSearch
                ? `No records match "${debouncedSearch}". Try searching with a different name or phone number.`
                : 'Start by creating a catering event. You can save with whatever details you have now!'}
            </p>
          </div>

          {!debouncedSearch && (
            <div className="pt-2">
              <Link to="/bookings/new">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" leftIcon={<Plus className="w-4 h-4" />}>
                  Create Event
                </Button>
              </Link>
            </div>
          )}
        </div>
      ) : (
        /* 6. Records Layout: Desktop Table & Mobile Cards */
        <div className="space-y-4">
          {/* Desktop View (>= lg) */}
          <div className="hidden lg:block shadow-xs rounded-2xl overflow-hidden border border-slate-200/90 bg-white">
            <BookingTable
              bookings={displayedBookings}
              onDeleteClick={(booking) => setDeletingBooking(booking)}
            />
          </div>

          {/* Mobile & Tablet Card Grid (< lg) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3">
            {displayedBookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onDeleteClick={(b) => setDeletingBooking(b)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Deletion */}
      <DeleteBookingModal
        isOpen={!!deletingBooking}
        onClose={() => setDeletingBooking(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={deleteMutation.isPending}
        bookingTitle={deletingBooking?.title || ''}
      />
    </div>
  );
};

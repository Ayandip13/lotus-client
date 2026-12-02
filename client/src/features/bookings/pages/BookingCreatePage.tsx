import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookingFormData } from '../types/booking.types';
import { BookingForm } from '../components/BookingForm';
import { Alert } from '../../../components/ui/Alert';
import { useCreateBooking } from '../hooks/useBookings';
import { useCreateTransaction } from '../../transactions/hooks/useTransactions';

export const BookingCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const createMutation = useCreateBooking();
  const createTransactionMutation = useCreateTransaction();

  const handleSubmit = async (data: BookingFormData) => {
    try {
      setErrorMessage(null);
      const { advanceAmount, advancePaymentMethod, advanceNotes, ...bookingPayload } = data;
      const newBooking = await createMutation.mutateAsync(bookingPayload);

      if (advanceAmount && advanceAmount > 0) {
        const formData = new FormData();
        formData.append('transactionType', 'BUSINESS_INCOME');
        formData.append('amount', advanceAmount.toString());
        formData.append('transactionDate', new Date().toISOString());
        formData.append(
          'description',
          advanceNotes?.trim() || `Advance Payment - ${newBooking.title || 'Catering Event'}`
        );
        formData.append('paymentSource', 'COMMON_BUSINESS');
        formData.append('paymentMethod', advancePaymentMethod || 'CASH');
        formData.append('relatedEvent', newBooking._id);
        await createTransactionMutation.mutateAsync(formData);
      }

      setSuccessMessage('Booking record created successfully!');

      setTimeout(() => {
        navigate(`/bookings/${newBooking._id}`);
      }, 500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create booking. Please verify all required fields.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Context */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          New Catering Booking / Event
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Record a new customer reservation, guest contact information, and event date.
        </p>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <Alert variant="success" title="Success">
          {successMessage}
        </Alert>
      )}

      {/* Error Notification */}
      {errorMessage && (
        <Alert variant="error" title="Creation Failed">
          {errorMessage}
        </Alert>
      )}

      {/* Reusable Form Component */}
      <BookingForm
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || createTransactionMutation.isPending}
        submitLabel="Create Booking Record"
        cancelHref="/bookings"
      />
    </div>
  );
};

export interface CancellableBookingShape {
  status: 'CONFIRMED' | 'CANCELLED';
  event: {
    dateTime: string | Date;
  };
}

/**
 * Returns true only when a booking is still CONFIRMED and its event has not started.
 */
export function canCancelBooking(
  booking: CancellableBookingShape,
  now: Date = new Date()
): boolean {
  if (booking.status !== 'CONFIRMED') {
    return false;
  }
  const eventTime =
    booking.event.dateTime instanceof Date
      ? booking.event.dateTime
      : new Date(booking.event.dateTime);
  if (Number.isNaN(eventTime.getTime())) {
    return false;
  }
  return eventTime.getTime() > now.getTime();
}

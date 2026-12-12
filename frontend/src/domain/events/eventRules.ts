export interface BookableEventShape {
  dateTime: string | Date;
  seatsAvailable: number;
}

/**
 * Returns true only when the event has seats remaining and has not yet started.
 */
export function canBookEvent(
  event: BookableEventShape,
  now: Date = new Date()
): boolean {
  if (event.seatsAvailable < 1) {
    return false;
  }
  const eventTime =
    event.dateTime instanceof Date ? event.dateTime : new Date(event.dateTime);
  if (Number.isNaN(eventTime.getTime())) {
    return false;
  }
  return eventTime.getTime() > now.getTime();
}

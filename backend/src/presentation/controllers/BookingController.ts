import { Request, Response } from 'express';
import { UnauthorizedError } from '../../domain/errors/DomainError';
import { BookingService } from '../../services/BookingService';
import {
  bookingIdParamSchema,
  bookTicketsSchema,
} from '../validators/bookingValidators';
import { eventIdParamSchema } from '../validators/eventValidators';

/**
 * HTTP controller adapting booking endpoints to BookingService use cases.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const { id: eventId } = eventIdParamSchema.parse(req.params);
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await this.bookingService.bookTickets(
      userId,
      eventId,
      tickets
    );
    res.status(201).json(booking);
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const bookings = await this.bookingService.getUserBookings(userId);
    res.status(200).json(bookings);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const { id: bookingId } = bookingIdParamSchema.parse(req.params);
    const cancelled = await this.bookingService.cancelBooking(
      userId,
      bookingId
    );
    res.status(200).json(cancelled);
  };

  private requireUserId(req: Request): string {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    return req.user.userId;
  }
}

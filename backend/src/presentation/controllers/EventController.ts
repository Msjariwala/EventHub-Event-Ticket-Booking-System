import { Request, Response } from 'express';
import { EventService } from '../../services/EventService';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/eventValidators';

/**
 * HTTP controller adapting /api/events requests to EventService use cases.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const payload = createEventSchema.parse(req.body);
    const created = await this.eventService.createEvent(payload);
    res.status(201).json(created);
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcomingEvents();
    res.status(200).json(events);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const criteria = searchEventsQuerySchema.parse(req.query);
    const events = await this.eventService.searchEvents(criteria);
    res.status(200).json(events);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = eventIdParamSchema.parse(req.params);
    const payload = updateEventSchema.parse(req.body);
    const updated = await this.eventService.updateEvent(id, payload);
    res.status(200).json(updated);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = eventIdParamSchema.parse(req.params);
    await this.eventService.deleteEvent(id);
    res.status(200).json({ message: 'Event deleted successfully' });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { id } = eventIdParamSchema.parse(req.params);
    const { seats } = addSeatsSchema.parse(req.body);
    const updated = await this.eventService.addSeats(id, seats);
    res.status(200).json(updated);
  };
}

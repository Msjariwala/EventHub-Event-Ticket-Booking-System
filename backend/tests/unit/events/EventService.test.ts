import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  CreateEventInput,
  EventService,
} from '../../../src/services/EventService';
import { IEventRepository } from '../../../src/domain/repositories/IEventRepository';
import { Event } from '../../../src/domain/entities/Event';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../../src/domain/errors/DomainError';

function createMockEventRepository() {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEventCode: vi.fn(),
    findUpcoming: vi.fn(),
    search: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    hasBookings: vi.fn(),
    addSeats: vi.fn(),
  };
}

describe('EventService', () => {
  let eventRepo: ReturnType<typeof createMockEventRepository>;
  let eventService: EventService;

  const futureDate = new Date('2027-06-15T18:00:00.000Z');
  const sampleEvent: Event = {
    id: 'event-1',
    eventCode: 'CONF-2027',
    name: 'Tech Summit 2027',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: futureDate,
    ticketPrice: 99.5,
    seatsAvailable: 120,
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
  };

  function buildCreateInput(
    overrides: Partial<CreateEventInput> = {}
  ): CreateEventInput {
    return {
      eventCode: 'CONF-2027',
      name: 'Tech Summit 2027',
      venue: 'Grand Hall',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 99.5,
      seatsAvailable: 120,
      ...overrides,
    };
  }

  beforeEach(() => {
    eventRepo = createMockEventRepository();
    eventService = new EventService(eventRepo as unknown as IEventRepository);
  });

  describe('createEvent', () => {
    it('creates a new event with trimmed fields and uppercase eventCode', async () => {
      eventRepo.findByEventCode.mockResolvedValue(null);
      eventRepo.create.mockResolvedValue(sampleEvent);

      const created = await eventService.createEvent(
        buildCreateInput({
          eventCode: '  conf-2027  ',
          name: '  Tech Summit 2027  ',
          venue: '  Grand Hall  ',
          category: '  Conference  ',
        })
      );

      expect(eventRepo.findByEventCode).toHaveBeenCalledWith('CONF-2027');
      expect(eventRepo.create).toHaveBeenCalledWith(buildCreateInput());
      expect(created).toEqual(sampleEvent);
    });

    it('throws ConflictError when an event with the same eventCode already exists', async () => {
      eventRepo.findByEventCode.mockResolvedValue(sampleEvent);

      await expect(
        eventService.createEvent(buildCreateInput({ eventCode: 'conf-2027' }))
      ).rejects.toThrow(ConflictError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('throws ValidationError when eventCode, name, venue, or category is blank', async () => {
      await expect(
        eventService.createEvent(buildCreateInput({ eventCode: '   ' }))
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.createEvent(buildCreateInput({ name: '   ' }))
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.createEvent(buildCreateInput({ venue: '' }))
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.createEvent(buildCreateInput({ category: '   ' }))
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('throws ValidationError when ticketPrice is negative or seatsAvailable is invalid', async () => {
      await expect(
        eventService.createEvent(buildCreateInput({ ticketPrice: -10 }))
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.createEvent(buildCreateInput({ seatsAvailable: -1 }))
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.createEvent(buildCreateInput({ seatsAvailable: 10.5 }))
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('throws ValidationError when creating an event with ticketPrice 0 or seatsAvailable 0', async () => {
      await expect(
        eventService.createEvent(buildCreateInput({ ticketPrice: 0 }))
      ).rejects.toThrow('Ticket price must be greater than 0');
      await expect(
        eventService.createEvent(buildCreateInput({ seatsAvailable: 0 }))
      ).rejects.toThrow('Seats must be a whole number of at least 1');

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('throws ValidationError when dateTime is invalid', async () => {
      await expect(
        eventService.createEvent(
          buildCreateInput({ dateTime: new Date('invalid-date') })
        )
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('listUpcomingEvents', () => {
    it('returns upcoming events queried from the current timestamp', async () => {
      vi.useFakeTimers();
      const now = new Date('2026-12-11T00:00:00.000Z');
      vi.setSystemTime(now);

      try {
        eventRepo.findUpcoming.mockResolvedValue([sampleEvent]);

        const events = await eventService.listUpcomingEvents();

        expect(eventRepo.findUpcoming).toHaveBeenCalledWith(now);
        expect(events).toEqual([sampleEvent]);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('searchEvents', () => {
    it('normalizes search filters and delegates to eventRepository.search', async () => {
      const startDate = new Date('2027-01-01T00:00:00.000Z');
      const endDate = new Date('2027-12-31T23:59:59.000Z');
      eventRepo.search.mockResolvedValue([sampleEvent]);

      const results = await eventService.searchEvents({
        name: '  Summit  ',
        venue: '  Grand  ',
        category: '  Conference  ',
        startDate,
        endDate,
        minPrice: 20,
        maxPrice: 200,
      });

      expect(eventRepo.search).toHaveBeenCalledWith({
        name: 'Summit',
        venue: 'Grand',
        category: 'conference',
        startDate,
        endDate,
        minPrice: 20,
        maxPrice: 200,
      });
      expect(results).toEqual([sampleEvent]);
    });

    it('throws ValidationError when date range or price range is inverted', async () => {
      await expect(
        eventService.searchEvents({
          startDate: new Date('2027-12-31T00:00:00.000Z'),
          endDate: new Date('2027-01-01T00:00:00.000Z'),
        })
      ).rejects.toThrow(ValidationError);

      await expect(
        eventService.searchEvents({
          minPrice: 200,
          maxPrice: 50,
        })
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.search).not.toHaveBeenCalled();
    });

    it('throws ValidationError when search prices are negative or dates are invalid', async () => {
      await expect(
        eventService.searchEvents({ minPrice: -5 })
      ).rejects.toThrow(ValidationError);

      await expect(
        eventService.searchEvents({ startDate: new Date('invalid-date') })
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.search).not.toHaveBeenCalled();
    });
  });

  describe('updateEvent', () => {
    it('updates event details and allows keeping the same eventCode', async () => {
      const updated = {
        ...sampleEvent,
        name: 'Tech Summit Updated',
        ticketPrice: 120,
      };
      eventRepo.findById.mockResolvedValue(sampleEvent);
      eventRepo.findByEventCode.mockResolvedValue(sampleEvent);
      eventRepo.update.mockResolvedValue(updated);

      const result = await eventService.updateEvent('event-1', {
        eventCode: '  conf-2027  ',
        name: '  Tech Summit Updated  ',
        ticketPrice: 120,
      });

      expect(eventRepo.findById).toHaveBeenCalledWith('event-1');
      expect(eventRepo.findByEventCode).toHaveBeenCalledWith('CONF-2027');
      expect(eventRepo.update).toHaveBeenCalledWith('event-1', {
        eventCode: 'CONF-2027',
        name: 'Tech Summit Updated',
        ticketPrice: 120,
      });
      expect(result).toEqual(updated);
    });

    it('throws NotFoundError when updating a non-existent event', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(
        eventService.updateEvent('missing-id', { name: 'Updated Name' })
      ).rejects.toThrow(NotFoundError);

      expect(eventRepo.update).not.toHaveBeenCalled();
    });

    it('throws ConflictError when changing eventCode to one belonging to another event', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);
      eventRepo.findByEventCode.mockResolvedValue({
        ...sampleEvent,
        id: 'event-2',
        eventCode: 'OTHER-2027',
      });

      await expect(
        eventService.updateEvent('event-1', { eventCode: 'other-2027' })
      ).rejects.toThrow(ConflictError);

      expect(eventRepo.update).not.toHaveBeenCalled();
    });

    it('throws ValidationError when update payload has no fields', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);

      await expect(eventService.updateEvent('event-1', {})).rejects.toThrow(
        ValidationError
      );

      expect(eventRepo.update).not.toHaveBeenCalled();
    });

    it('throws ValidationError when updated field values are invalid', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);

      await expect(
        eventService.updateEvent('event-1', { name: '   ' })
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.updateEvent('event-1', { ticketPrice: -5 })
      ).rejects.toThrow(ValidationError);
      await expect(
        eventService.updateEvent('event-1', { seatsAvailable: 2.5 })
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.update).not.toHaveBeenCalled();
    });

    it('throws ValidationError when updating an event with ticketPrice 0 or seatsAvailable 0', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);

      await expect(
        eventService.updateEvent('event-1', { ticketPrice: 0 })
      ).rejects.toThrow('Ticket price must be greater than 0');
      await expect(
        eventService.updateEvent('event-1', { seatsAvailable: 0 })
      ).rejects.toThrow('Seats must be a whole number of at least 1');

      expect(eventRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteEvent', () => {
    it('deletes an existing event when it has no bookings', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);
      eventRepo.hasBookings.mockResolvedValue(false);
      eventRepo.delete.mockResolvedValue(undefined);

      await eventService.deleteEvent('event-1');

      expect(eventRepo.findById).toHaveBeenCalledWith('event-1');
      expect(eventRepo.hasBookings).toHaveBeenCalledWith('event-1');
      expect(eventRepo.delete).toHaveBeenCalledWith('event-1');
    });

    it('throws NotFoundError when deleting a non-existent event', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(eventService.deleteEvent('missing-id')).rejects.toThrow(
        NotFoundError
      );

      expect(eventRepo.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictError when deleting an event that has existing bookings', async () => {
      eventRepo.findById.mockResolvedValue(sampleEvent);
      eventRepo.hasBookings.mockResolvedValue(true);

      await expect(eventService.deleteEvent('event-1')).rejects.toThrow(
        ConflictError
      );

      expect(eventRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe('addSeats', () => {
    it('adds a positive whole number of seats to an existing event', async () => {
      const updatedEvent = { ...sampleEvent, seatsAvailable: 170 };
      eventRepo.findById.mockResolvedValue(sampleEvent);
      eventRepo.addSeats.mockResolvedValue(updatedEvent);

      const result = await eventService.addSeats('event-1', 50);

      expect(eventRepo.findById).toHaveBeenCalledWith('event-1');
      expect(eventRepo.addSeats).toHaveBeenCalledWith('event-1', 50);
      expect(result).toEqual(updatedEvent);
    });

    it('throws ValidationError when seats is zero, negative, or fractional', async () => {
      await expect(eventService.addSeats('event-1', 0)).rejects.toThrow(
        ValidationError
      );
      await expect(eventService.addSeats('event-1', -5)).rejects.toThrow(
        ValidationError
      );
      await expect(eventService.addSeats('event-1', 2.5)).rejects.toThrow(
        ValidationError
      );

      expect(eventRepo.addSeats).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when adding seats to a non-existent event', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(eventService.addSeats('missing-id', 25)).rejects.toThrow(
        NotFoundError
      );

      expect(eventRepo.addSeats).not.toHaveBeenCalled();
    });
  });
});

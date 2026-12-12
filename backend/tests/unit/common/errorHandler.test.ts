import { describe, it, expect, vi } from 'vitest';
import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { errorHandler } from '../../../src/presentation/middlewares/errorHandler';
import { ConflictError } from '../../../src/domain/errors/DomainError';

function createMockResponse() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

describe('errorHandler', () => {
  it('maps DomainError instances to their statusCode and JSON error body', () => {
    const err = new ConflictError('Event code already exists');
    const res = createMockResponse();

    errorHandler(err, {} as Request, res, vi.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: 'Event code already exists',
      },
    });
  });

  it('maps ZodError validation failures to 400 VALIDATION_ERROR', () => {
    const schema = z.object({ tickets: z.number().int().min(1) });
    const parsed = schema.safeParse({ tickets: 0 });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const res = createMockResponse();
    errorHandler(parsed.error, {} as Request, res, vi.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });
  });

  it('maps Prisma unique constraint error P2002 to 409 CONFLICT', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed on the fields: (`event_code`)',
      { code: 'P2002', clientVersion: '6.19.3' }
    );
    const res = createMockResponse();

    errorHandler(prismaError, {} as Request, res, vi.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: 'A record with this unique value already exists',
      },
    });
  });

  it('maps malformed JSON SyntaxError (status 400) to 400 VALIDATION_ERROR', () => {
    const syntaxErr = Object.assign(new SyntaxError('Unexpected token }'), {
      status: 400,
    });
    const res = createMockResponse();

    errorHandler(syntaxErr, {} as Request, res, vi.fn() as NextFunction);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON payload',
      },
    });
  });
});

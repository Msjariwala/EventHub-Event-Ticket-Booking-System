import { z } from 'zod';

const emailSchema = z
  .string({ required_error: 'A valid email address is required' })
  .trim()
  .email('A valid email address is required');

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(1, 'Name is required'),
  email: emailSchema,
  password: z
    .string({ required_error: 'Password must be at least 6 characters long' })
    .refine((val) => val.trim().length > 0 && val.length >= 6, {
      message: 'Password must be at least 6 characters long',
    }),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Password is required' })
    .refine((val) => val.trim().length > 0, {
      message: 'Password is required',
    }),
});

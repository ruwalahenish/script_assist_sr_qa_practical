import { z } from 'zod';

/** Contract of a booking as returned by Restful-Booker. */
export const bookingSchema = z.object({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number(),
  depositpaid: z.boolean(),
  bookingdates: z.object({
    checkin: z.iso.date(),
    checkout: z.iso.date(),
  }),
  additionalneeds: z.string().optional(),
});

/** POST /booking wraps the booking together with its generated id. */
export const createdBookingSchema = z.object({
  bookingid: z.number().int().positive(),
  booking: bookingSchema,
});

export const tokenSchema = z.object({ token: z.string().min(1) });

/** POST /auth answers 200 even for bad credentials and signals failure in the body. */
export const authFailureSchema = z.object({ reason: z.string() });

export type Booking = z.infer<typeof bookingSchema>;

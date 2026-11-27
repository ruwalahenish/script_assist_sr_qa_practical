import { randomUUID } from 'node:crypto';
import type { Booking } from '@api/schemas';

/**
 * Builds a valid, unique booking. Unique names keep parallel tests from colliding on a shared,
 * public service and make leftovers easy to spot.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: `Ada-${randomUUID().slice(0, 8)}`,
    lastname: 'Tester',
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

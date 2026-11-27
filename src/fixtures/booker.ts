import { test as base, expect } from '@playwright/test';
import { booker as bookerApp } from '@config/apps';
import { env } from '@config/env';
import { BookerClient } from '@api/BookerClient';
import { createdBookingSchema, tokenSchema, type Booking } from '@api/schemas';
import { buildBooking } from '@data/booking';
import { parseBody } from '@utils/schema';

export interface CreatedBooking {
  id: number;
  data: Booking;
}

/** Creates bookings for a test and guarantees they are removed afterwards. */
export class BookingTracker {
  private readonly ids = new Set<number>();

  constructor(private readonly client: BookerClient) {}

  async create(overrides: Partial<Booking> = {}): Promise<CreatedBooking> {
    const data = buildBooking(overrides);
    const response = await this.client.createBooking(data);
    expect(response.status(), 'fixture could not create a booking').toBe(200);
    const { bookingid } = await parseBody(response, createdBookingSchema);
    this.track(bookingid);
    return { id: bookingid, data };
  }

  /** Register an id created elsewhere (e.g. by the test under test) for cleanup. */
  track(id: number): void {
    this.ids.add(id);
  }

  /** Best effort: tests may already have deleted the booking (the API then answers 405). */
  async cleanup(): Promise<void> {
    await Promise.allSettled([...this.ids].map((id) => this.client.deleteBooking(id)));
    this.ids.clear();
  }
}

type WorkerFixtures = { bookerToken: string };
type TestFixtures = { booker: BookerClient; bookings: BookingTracker };

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // One token per worker: obtained with a throwaway request context, since `request` is test-scoped.
  bookerToken: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext({ baseURL: bookerApp.baseURL });
      try {
        const client = new BookerClient(context);
        const response = await client.createToken({
          username: env.BOOKER_USERNAME,
          password: env.BOOKER_PASSWORD,
        });
        const { token } = await parseBody(response, tokenSchema);
        await use(token);
      } finally {
        await context.dispose();
      }
    },
    { scope: 'worker' },
  ],

  booker: async ({ request, bookerToken }, use) => {
    await use(new BookerClient(request, bookerToken));
  },

  bookings: async ({ booker }, use) => {
    const tracker = new BookingTracker(booker);
    try {
      await use(tracker);
    } finally {
      // Runs even when the test body throws, so failed tests never leak data.
      await tracker.cleanup();
    }
  },
});

export { expect } from '@playwright/test';

import { test, expect } from '@fixtures/booker';
import { bookingSchema } from '@api/schemas';
import { buildBooking } from '@data/booking';
import { parseBody } from '@utils/schema';

test.describe('Restful-Booker: negative cases', () => {
  test.describe('invalid or missing token', () => {
    test(
      'PUT with an invalid token is forbidden and changes nothing',
      { tag: ['@regression'] },
      async ({ booker, bookings }) => {
        const { id, data } = await bookings.create();

        const response = await booker.withToken('invalid-token').updateBooking(id, buildBooking());
        expect(response.status()).toBe(403);

        const stored = await parseBody(await booker.getBooking(id), bookingSchema);
        expect(stored).toEqual(data);
      },
    );

    test(
      'DELETE without a token is forbidden and the booking survives',
      { tag: ['@smoke'] },
      async ({ booker, bookings }) => {
        const { id } = await bookings.create();

        const response = await booker.withToken(undefined).deleteBooking(id);
        expect(response.status()).toBe(403);
        expect((await booker.getBooking(id)).status()).toBe(200);
      },
    );
  });

  test.describe('invalid payload', () => {
    test(
      'POST with missing required fields is rejected and creates nothing usable',
      { tag: ['@regression'] },
      async ({ booker }) => {
        const response = await booker.createBooking({ firstname: 'Only-a-name' });
        // Quirk: the API answers 500 where 400 would be correct. Assert "rejected", not the exact code,
        // so the test stays valid if the service is ever fixed to return 400.
        expect([400, 500]).toContain(response.status());
      },
    );

    test(
      'PUT with an incomplete body is a bad request and keeps the original data',
      { tag: ['@regression'] },
      async ({ booker, bookings }) => {
        const { id, data } = await bookings.create();

        const response = await booker.updateBooking(id, { firstname: 'Incomplete' });
        expect(response.status()).toBe(400);

        const stored = await parseBody(await booker.getBooking(id), bookingSchema);
        expect(stored).toEqual(data);
      },
    );
  });

  test.describe('non-existent booking', () => {
    // A deleted booking's id is guaranteed not to exist, unlike a hardcoded "big number".
    async function goneId(
      bookings: { create: () => Promise<{ id: number }> },
      deleteIt: (id: number) => Promise<unknown>,
    ) {
      const { id } = await bookings.create();
      await deleteIt(id);
      return id;
    }

    test('GET returns 404', { tag: ['@smoke'] }, async ({ booker, bookings }) => {
      const id = await goneId(bookings, (i) => booker.deleteBooking(i));
      expect((await booker.getBooking(id)).status()).toBe(404);
    });

    test(
      'PUT, PATCH and DELETE are rejected with 405',
      { tag: ['@regression'] },
      async ({ booker, bookings }) => {
        const id = await goneId(bookings, (i) => booker.deleteBooking(i));
        // Quirk: Restful-Booker answers 405 (not 404) for mutations on unknown ids.
        expect((await booker.updateBooking(id, buildBooking())).status()).toBe(405);
        expect((await booker.patchBooking(id, { lastname: 'x' })).status()).toBe(405);
        expect((await booker.deleteBooking(id)).status()).toBe(405);
      },
    );
  });
});

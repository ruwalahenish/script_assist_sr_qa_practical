import { test, expect } from '@fixtures/booker';
import { bookingSchema, createdBookingSchema, tokenSchema, authFailureSchema } from '@api/schemas';
import { env } from '@config/env';
import { buildBooking } from '@data/booking';
import { parseBody } from '@utils/schema';

// Every test creates its own data: the shared service resets and sleeps, so existing data is never used.
test.describe('Restful-Booker: authentication', () => {
  test('valid credentials return a token', { tag: ['@smoke'] }, async ({ booker }) => {
    const response = await booker.createToken({
      username: env.BOOKER_USERNAME,
      password: env.BOOKER_PASSWORD,
    });
    expect(response.status()).toBe(200);
    await parseBody(response, tokenSchema);
  });

  test('bad credentials return no token', { tag: ['@regression'] }, async ({ booker }) => {
    const response = await booker.createToken({ username: env.BOOKER_USERNAME, password: 'nope' });
    // Quirk: the API answers 200 and reports the failure in the body.
    expect(response.status()).toBe(200);
    const body = await parseBody(response, authFailureSchema);
    expect(body.reason).toBe('Bad credentials');
  });
});

test.describe('Restful-Booker: booking lifecycle', () => {
  test(
    'a booking can be created, read, replaced, patched and deleted',
    { tag: ['@smoke'] },
    async ({ booker, bookings }) => {
      const original = buildBooking();
      let id = 0;

      await test.step('create (POST)', async () => {
        const response = await booker.createBooking(original);
        expect(response.status()).toBe(200);
        const created = await parseBody(response, createdBookingSchema);
        id = created.bookingid;
        bookings.track(id); // cleanup safety net if a later step fails
        expect(created.booking).toEqual(original);
      });

      await test.step('read (GET)', async () => {
        const response = await booker.getBooking(id);
        expect(response.status()).toBe(200);
        expect(await parseBody(response, bookingSchema)).toEqual(original);
      });

      const replacement = buildBooking({ firstname: 'Replaced', totalprice: 999 });
      await test.step('replace (PUT)', async () => {
        const response = await booker.updateBooking(id, replacement);
        expect(response.status()).toBe(200);
        expect(await parseBody(response, bookingSchema)).toEqual(replacement);
      });

      await test.step('patch (PATCH)', async () => {
        const response = await booker.patchBooking(id, { lastname: 'Patched' });
        expect(response.status()).toBe(200);
        expect(await parseBody(response, bookingSchema)).toEqual({
          ...replacement,
          lastname: 'Patched',
        });
      });

      await test.step('delete (DELETE) and confirm it is gone', async () => {
        const response = await booker.deleteBooking(id);
        expect(response.status()).toBe(201); // Quirk: the API answers 201 Created for deletes.
        expect((await booker.getBooking(id)).status()).toBe(404);
      });
    },
  );

  test('PUT replaces every field', { tag: ['@regression'] }, async ({ booker, bookings }) => {
    const { id } = await bookings.create();
    const replacement = buildBooking({
      firstname: 'Put',
      depositpaid: false,
      additionalneeds: undefined,
    });

    const response = await booker.updateBooking(id, replacement);
    expect(response.status()).toBe(200);

    const stored = await parseBody(await booker.getBooking(id), bookingSchema);
    expect(stored.firstname).toBe('Put');
    expect(stored.depositpaid).toBe(false);
  });

  test(
    'PATCH changes only the supplied fields',
    { tag: ['@regression'] },
    async ({ booker, bookings }) => {
      const { id, data } = await bookings.create();

      const response = await booker.patchBooking(id, { totalprice: 777 });
      expect(response.status()).toBe(200);

      const stored = await parseBody(await booker.getBooking(id), bookingSchema);
      expect(stored.totalprice).toBe(777);
      expect(stored.firstname).toBe(data.firstname); // untouched
      expect(stored.bookingdates).toEqual(data.bookingdates);
    },
  );
});

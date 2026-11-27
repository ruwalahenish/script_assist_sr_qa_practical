import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './schemas';

export interface Credentials {
  username: string;
  password: string;
}

/**
 * Thin, reusable client for Restful-Booker. It returns raw APIResponse objects on purpose:
 * tests decide what to assert (status, schema, body), so negative cases stay easy to write.
 * Token auth is carried as the `token` cookie the API expects.
 */
export class BookerClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** Same transport, different token. Used for invalid-token and no-token scenarios. */
  withToken(token: string | undefined): BookerClient {
    return new BookerClient(this.request, token);
  }

  private get headers(): Record<string, string> {
    return {
      Accept: 'application/json',
      ...(this.token ? { Cookie: `token=${this.token}` } : {}),
    };
  }

  createToken(credentials: Credentials): Promise<APIResponse> {
    return this.request.post('/auth', { data: credentials, headers: this.headers });
  }

  createBooking(booking: Partial<Booking>): Promise<APIResponse> {
    return this.request.post('/booking', { data: booking, headers: this.headers });
  }

  getBooking(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`, { headers: this.headers });
  }

  updateBooking(id: number, booking: Partial<Booking>): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: this.headers });
  }

  patchBooking(id: number, changes: Partial<Booking>): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: changes, headers: this.headers });
  }

  deleteBooking(id: number): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: this.headers });
  }
}

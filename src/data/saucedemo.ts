import { env } from '@config/env';
import { saucedemo } from '@config/apps';

/** Roles that can actually sign in (locked_out_user is covered by a dedicated login test). */
export type SauceRole = Exclude<keyof typeof saucedemo.roles, 'lockedOut'>;

export function credentialsFor(role: keyof typeof saucedemo.roles) {
  return { username: saucedemo.roles[role], password: env.SAUCEDEMO_PASSWORD };
}

export const INVALID_PASSWORD = 'definitely-not-the-password';

export interface CheckoutInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export const validCheckoutInfo: CheckoutInfo = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  postalCode: '380015',
};

/** Product names are the only stable identifier for catalogue items. */
export const PRODUCTS = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
  boltTShirt: 'Sauce Labs Bolt T-Shirt',
  onesie: 'Sauce Labs Onesie',
} as const;

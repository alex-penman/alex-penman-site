import assert from 'node:assert/strict';
import test from 'node:test';
import bookingApi from '../api/booking.js';
import { DEFAULT_PRICES, OFFERS, formatUsd } from '../lib/config.js';
import { checkQuotedPrice, lessonPrices, validatePrices, verifyGroupPayment } from '../lib/pricing.js';

test('lesson prices default to US$23 and US$10 for a 50-minute lesson', async () => {
  const client = { query: async () => ({ rows: [] }) };
  assert.deepEqual(await lessonPrices(client), { individualCents: 2300, groupCents: 1000 });
  assert.equal(OFFERS.single.minutes, 50);
  assert.equal(formatUsd(DEFAULT_PRICES.individualCents), 'US$23');
});

test('edited rates use integer cents and stale quotes require a refresh', async () => {
  const prices = validatePrices({ individualCents: 2550, groupCents: 1250 });
  const client = { query: async () => ({ rows: [{ value: prices }] }) };
  assert.deepEqual(await lessonPrices(client), prices);
  assert.equal(formatUsd(prices.groupCents), 'US$12.50');
  assert.throws(() => validatePrices({ ...prices, groupCents: 12.5 }));
  assert.throws(() => checkQuotedPrice(1000, prices.groupCents), { status: 409 });
  assert.doesNotThrow(() => checkQuotedPrice(1250, prices.groupCents));
});

test('group payment finalizes against the checkout price, including legacy US$10 sessions', () => {
  const session = { payment_status: 'paid', currency: 'usd', amount_subtotal: 1250, metadata: { group_price_cents: '1250' } };
  assert.doesNotThrow(() => verifyGroupPayment(session));
  assert.throws(() => verifyGroupPayment({ ...session, amount_subtotal: 1000 }));
  assert.doesNotThrow(() => verifyGroupPayment({ ...session, amount_subtotal: 1000, metadata: {} }));
  assert.throws(() => verifyGroupPayment({ ...session, payment_status: 'unpaid' }));
});

test('the pricing write requires owner authentication', async () => {
  const response = {
    setHeader() {},
    status(code) { this.statusCode = code; return this; },
    json() {},
  };
  await bookingApi({ method: 'POST', query: { action: 'admin-prices' }, headers: {}, body: DEFAULT_PRICES }, response);
  assert.equal(response.statusCode, 401);
});

import { AppError, DEFAULT_PRICES, MAX_PRICE_CENTS, MIN_PRICE_CENTS } from './config.js';
import { saveSetting, setting } from './db.js';

const priceSetting = 'lesson_prices';

function validPrice(cents) {
  return Number.isInteger(cents) && cents >= MIN_PRICE_CENTS && cents <= MAX_PRICE_CENTS;
}

export function validatePrices(input) {
  const { individualCents, groupCents } = input ?? {};
  if (!validPrice(individualCents) || !validPrice(groupCents)) {
    throw new AppError('Enter valid USD prices with up to two decimal places.');
  }
  return { individualCents, groupCents };
}

export async function lessonPrices(client) {
  if (!client && !process.env.DATABASE_URL) return DEFAULT_PRICES;
  return await setting(priceSetting, client) ?? DEFAULT_PRICES;
}

export async function savePrices(input) {
  const prices = validatePrices(input);
  await saveSetting(priceSetting, prices);
  return prices;
}

export function checkQuotedPrice(quotedCents, actualCents) {
  if (quotedCents !== undefined && quotedCents !== actualCents) {
    throw new AppError('This lesson price has changed. Refresh the page to see the latest price.', 409);
  }
}

export function verifyGroupPayment(session) {
  // Sessions created before editable pricing always used a US$10 subtotal.
  const quotedCents = Number(session.metadata?.group_price_cents ?? 1000);
  if (!validPrice(quotedCents) || session.payment_status !== 'paid' || session.currency !== 'usd' || session.amount_subtotal !== quotedCents) {
    throw new AppError('Group payment could not be verified.');
  }
}

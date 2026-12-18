import { toNumber } from "./utils";

export type SupportedCurrency = "ETB" | "USD";

export const DEFAULT_ETB_PER_USD = 128;

export function parseCurrency(input?: string | null): SupportedCurrency {
  return input === "USD" ? "USD" : "ETB";
}

export function formatPrice(
  amount: number | string | unknown,
  currency: SupportedCurrency = "ETB"
): string {
  const numeric = toNumber(amount, 0);

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    }).format(numeric);
  }

  const formattedNumber = new Intl.NumberFormat("en-ET", {
    maximumFractionDigits: 0,
  }).format(Math.round(numeric));
  return `ETB ${formattedNumber}`;
}

export function convertCurrency(
  amountETB: number,
  targetCurrency: SupportedCurrency,
  etbPerUsd = DEFAULT_ETB_PER_USD
): number {
  if (targetCurrency === "ETB") return Math.round(amountETB);
  return Math.round((amountETB / etbPerUsd) * 100) / 100;
}

export interface PriceableProduct {
  priceETB: unknown;
  compareAtPriceETB?: unknown;
  priceUSD: unknown;
  compareAtPriceUSD?: unknown;
}

export interface PriceableVariant {
  priceDeltaETB?: unknown;
  priceDeltaUSD?: unknown;
}

export function resolveUnitPrice(
  product: PriceableProduct,
  variant: PriceableVariant | null | undefined,
  currency: SupportedCurrency
): { price: number; compareAtPrice: number | null; discountPercent: number | null } {
  const base =
    currency === "USD"
      ? toNumber(product.priceUSD) + toNumber(variant?.priceDeltaUSD)
      : toNumber(product.priceETB) + toNumber(variant?.priceDeltaETB);

  const compareRaw =
    currency === "USD"
      ? product.compareAtPriceUSD != null
        ? toNumber(product.compareAtPriceUSD) + toNumber(variant?.priceDeltaUSD)
        : null
      : product.compareAtPriceETB != null
        ? toNumber(product.compareAtPriceETB) + toNumber(variant?.priceDeltaETB)
        : null;

  const compareAtPrice =
    compareRaw !== null && compareRaw > base ? compareRaw : null;

  const discountPercent =
    compareAtPrice !== null
      ? Math.round(((compareAtPrice - base) / compareAtPrice) * 100)
      : null;

  return {
    price: Math.max(0, base),
    compareAtPrice,
    discountPercent,
  };
}

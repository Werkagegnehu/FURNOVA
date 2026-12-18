import type { SupportedCurrency } from "./currency";

export const ETHIOPIAN_REGIONS = [
  "Addis Ababa",
  "Oromia",
  "Amhara",
  "Sidama",
  "Tigray",
  "Dire Dawa",
  "Central Ethiopia",
  "South Ethiopia",
  "South West Ethiopia",
  "Harari",
  "Somali",
  "Afar",
  "Benishangul-Gumuz",
  "Gambela",
] as const;

export const ADDIS_SUB_CITIES = [
  "Bole",
  "Kirkos",
  "Yeka",
  "Arada",
  "Lideta",
  "Nifas Silk-Lafto",
  "Kolfe Keranio",
  "Gulele",
  "Akaki Kaliti",
  "Lemi Kura",
] as const;

export const MAJOR_ETHIOPIAN_CITIES = [
  "Addis Ababa",
  "Adama",
  "Bishoftu",
  "Hawassa",
  "Bahir Dar",
  "Gondar",
  "Dire Dawa",
  "Mekelle",
  "Jimma",
  "Arba Minch",
  "Dessie",
  "Shashamane",
] as const;

export type DeliveryOptionKey =
  | "ADDIS_WHITE_GLOVE"
  | "ADDIS_STANDARD"
  | "REGIONAL_FREIGHT"
  | "INTERNATIONAL_AIR_SEA";

export interface DeliveryOptionDefinition {
  key: DeliveryOptionKey;
  label: string;
  description: string;
  etaLabel: string;
  feeETB: number;
  feeUSD: number;
  freeOverETB: number | null;
  freeOverUSD: number | null;
  eligibleScope: "addis" | "regional" | "international";
}

export const DELIVERY_OPTIONS: DeliveryOptionDefinition[] = [
  {
    key: "ADDIS_WHITE_GLOVE",
    label: "Addis Ababa White-Glove Delivery & Assembly",
    description:
      "In-room placement, full artisan assembly, and packaging removal across all Addis Ababa sub-cities.",
    etaLabel: "2–4 business days",
    feeETB: 1800,
    feeUSD: 15,
    freeOverETB: 75000,
    freeOverUSD: 600,
    eligibleScope: "addis",
  },
  {
    key: "ADDIS_STANDARD",
    label: "Addis Ababa Threshold Delivery",
    description: "Scheduled doorstep delivery within Addis Ababa.",
    etaLabel: "3–5 business days",
    feeETB: 950,
    feeUSD: 8,
    freeOverETB: 45000,
    freeOverUSD: 360,
    eligibleScope: "addis",
  },
  {
    key: "REGIONAL_FREIGHT",
    label: "Ethiopia Regional Insured Freight",
    description:
      "Crated protective transport to Adama, Bishoftu, Hawassa, Bahir Dar, Dire Dawa, Mekelle, and regional hubs.",
    etaLabel: "5–9 business days",
    feeETB: 3500,
    feeUSD: 28,
    freeOverETB: 180000,
    freeOverUSD: 1450,
    eligibleScope: "regional",
  },
  {
    key: "INTERNATIONAL_AIR_SEA",
    label: "International Crated Air / Sea Freight",
    description:
      "Export-grade ISPM-15 timber crating and tracked international freight with customs documentation.",
    etaLabel: "10–18 business days",
    feeETB: 24960,
    feeUSD: 195,
    freeOverETB: null,
    freeOverUSD: null,
    eligibleScope: "international",
  },
];

/**
 * Validates Ethiopian (+2519..., +2517..., 09..., 07...) and international E.164 numbers.
 */
export function normalizePhoneNumber(
  rawPhone: string,
  country = "Ethiopia"
): { valid: boolean; normalized: string; error?: string } {
  const cleaned = rawPhone.replace(/[\s\-().]/g, "");

  if (country.toLowerCase() === "ethiopia") {
    if (/^(\+251|251)(9|7)\d{8}$/.test(cleaned)) {
      const digits = cleaned.replace(/^(\+?251)/, "");
      return { valid: true, normalized: `+251${digits}` };
    }
    if (/^0(9|7)\d{8}$/.test(cleaned)) {
      return { valid: true, normalized: `+251${cleaned.slice(1)}` };
    }
    return {
      valid: false,
      normalized: cleaned,
      error:
        "Enter a valid Ethiopian phone number (e.g. +251 911 234 567 or 0911 234 567).",
    };
  }

  if (/^\+?[1-9]\d{7,14}$/.test(cleaned)) {
    return {
      valid: true,
      normalized: cleaned.startsWith("+") ? cleaned : `+${cleaned}`,
    };
  }

  return {
    valid: false,
    normalized: cleaned,
    error: "Enter a valid international phone number with country code.",
  };
}

export function calculateDeliveryFee(
  optionKey: DeliveryOptionKey,
  subtotal: number,
  currency: SupportedCurrency
): { fee: number; isFree: boolean; definition: DeliveryOptionDefinition } {
  const definition =
    DELIVERY_OPTIONS.find((item) => item.key === optionKey) ??
    DELIVERY_OPTIONS[0];

  const threshold =
    currency === "USD" ? definition.freeOverUSD : definition.freeOverETB;
  const baseFee = currency === "USD" ? definition.feeUSD : definition.feeETB;

  if (threshold !== null && subtotal >= threshold) {
    return { fee: 0, isFree: true, definition };
  }

  return { fee: baseFee, isFree: false, definition };
}

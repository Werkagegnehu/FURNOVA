import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { formatPrice, resolveUnitPrice } from "../src/lib/currency";
import {
  calculateDeliveryFee,
  normalizePhoneNumber,
} from "../src/lib/ethiopia";
import { computeCouponDiscount } from "../src/lib/orders";
import { verifyChapaWebhookSignature } from "../src/lib/payments";
import { checkoutSchema, registerSchema } from "../src/lib/validation";

describe("FURNOVA Currency & Pricing", () => {
  it("formats ETB and USD prices accurately", () => {
    expect(formatPrice(138000, "ETB")).toBe("ETB 138,000");
    expect(formatPrice(1080, "USD")).toBe("$1,080");
  });

  it("resolves base and variant pricing with discount calculation", () => {
    const product = {
      priceETB: 100000,
      compareAtPriceETB: 125000,
      priceUSD: 800,
      compareAtPriceUSD: 1000,
    };
    const variant = { priceDeltaETB: 5000, priceDeltaUSD: 40 };

    const etb = resolveUnitPrice(product, variant, "ETB");
    expect(etb.price).toBe(105000);
    expect(etb.compareAtPrice).toBe(130000);
    expect(etb.discountPercent).toBe(19);

    const usd = resolveUnitPrice(product, variant, "USD");
    expect(usd.price).toBe(840);
    expect(usd.compareAtPrice).toBe(1040);
  });
});

describe("Ethiopian Market Readiness", () => {
  it("validates and normalizes Ethiopian mobile formats (+2519, 09, +2517, 07)", () => {
    expect(normalizePhoneNumber("0911 234 567", "Ethiopia")).toEqual({
      valid: true,
      normalized: "+251911234567",
    });
    expect(normalizePhoneNumber("+251 701-554-321", "Ethiopia")).toEqual({
      valid: true,
      normalized: "+251701554321",
    });
    expect(normalizePhoneNumber("12345", "Ethiopia").valid).toBe(false);
  });

  it("validates international E.164 phone numbers when outside Ethiopia", () => {
    expect(normalizePhoneNumber("+46 70 123 4567", "Sweden")).toEqual({
      valid: true,
      normalized: "+46701234567",
    });
  });

  it("applies complimentary Addis White-Glove delivery above threshold", () => {
    const below = calculateDeliveryFee("ADDIS_WHITE_GLOVE", 45000, "ETB");
    expect(below.isFree).toBe(false);
    expect(below.fee).toBe(1800);

    const above = calculateDeliveryFee("ADDIS_WHITE_GLOVE", 90000, "ETB");
    expect(above.isFree).toBe(true);
    expect(above.fee).toBe(0);
  });
});

describe("Coupons & Checkout Validation", () => {
  it("enforces minimum order and caps discount at subtotal", () => {
    const pctCoupon = {
      discountType: "PERCENTAGE" as const,
      discountValue: 10,
      minOrderETB: 60000,
    };

    expect(computeCouponDiscount(pctCoupon, 40000, "ETB").eligible).toBe(false);
    expect(computeCouponDiscount(pctCoupon, 80000, "ETB")).toEqual({
      discount: 8000,
      eligible: true,
    });
  });

  it("validates checkout payload and rejects COD outside Ethiopia", () => {
    const badCod = checkoutSchema.safeParse({
      customerName: "Test Client",
      customerEmail: "client@example.com",
      customerPhone: "+46701234567",
      country: "Sweden",
      region: "Stockholm",
      city: "Stockholm",
      streetAddress: "Strandvagen 1",
      deliveryOption: "INTERNATIONAL_AIR_SEA",
      paymentProvider: "CASH_ON_DELIVERY",
      currency: "USD",
    });
    expect(badCod.success).toBe(false);

    const goodEthiopia = checkoutSchema.safeParse({
      customerName: "Abebe Bikila",
      customerEmail: "abebe@example.com",
      customerPhone: "0911223344",
      country: "Ethiopia",
      region: "Addis Ababa",
      city: "Addis Ababa",
      subCity: "Bole",
      streetAddress: "Cameroon Street 12",
      deliveryOption: "ADDIS_WHITE_GLOVE",
      paymentProvider: "CHAPA",
      currency: "ETB",
    });
    expect(goodEthiopia.success).toBe(true);
  });

  it("enforces strong user registration password rules", () => {
    expect(
      registerSchema.safeParse({
        name: "Amina",
        email: "amina@example.com",
        password: "weak",
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: "Amina Tesfaye",
        email: "amina@example.com",
        password: "StrongPassword1",
      }).success
    ).toBe(true);
  });
});

describe("Webhook Signature Verification", () => {
  it("verifies valid Chapa HMAC SHA-256 signature and rejects tampered payload", () => {
    const prev = process.env.CHAPA_WEBHOOK_SECRET;
    process.env.CHAPA_WEBHOOK_SECRET = "test_chapa_secret_123";
    const body = JSON.stringify({ tx_ref: "FNV-TX-123", status: "success" });
    const sig = crypto
      .createHmac("sha256", "test_chapa_secret_123")
      .update(body)
      .digest("hex");

    expect(verifyChapaWebhookSignature(body, sig)).toBe(true);
    expect(verifyChapaWebhookSignature(body, "invalid-sig")).toBe(false);
    process.env.CHAPA_WEBHOOK_SECRET = prev;
  });
});

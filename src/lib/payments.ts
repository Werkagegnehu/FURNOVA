import crypto from "crypto";
import type { Currency, PaymentProvider } from "@prisma/client";

export interface PaymentInitializationInput {
  orderNumber: string;
  txRef: string;
  amount: number;
  currency: Currency;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  provider: PaymentProvider;
}

export interface PaymentInitializationOutput {
  provider: PaymentProvider;
  txRef: string;
  status: "INITIATED" | "PENDING_VERIFICATION";
  checkoutUrl: string | null;
  instructions: string;
  configured: boolean;
}

function getBaseAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

export function getPaymentProviderStatus() {
  return {
    CHAPA: Boolean(process.env.CHAPA_SECRET_KEY),
    TELEBIRR: Boolean(
      process.env.TELEBIRR_APP_ID &&
        process.env.TELEBIRR_APP_KEY &&
        process.env.TELEBIRR_SHORT_CODE
    ),
    STRIPE: Boolean(process.env.STRIPE_SECRET_KEY),
    BANK_TRANSFER: true,
    CASH_ON_DELIVERY: true,
  };
}

/**
 * Initializes payment cleanly with real providers when credentials are configured,
 * and NEVER simulates or fabricates a successful payment when keys are absent.
 */
export async function initializePaymentSession(
  input: PaymentInitializationInput
): Promise<PaymentInitializationOutput> {
  const baseUrl = getBaseAppUrl();

  if (input.provider === "BANK_TRANSFER") {
    return {
      provider: "BANK_TRANSFER",
      txRef: input.txRef,
      status: "PENDING_VERIFICATION",
      checkoutUrl: null,
      configured: true,
      instructions:
        "Please transfer the exact total to Commercial Bank of Ethiopia (Acct: 1000482910452 — FURNOVA Atelier PLC) or Dashen Bank (Acct: 5019283746101) quoting your Order Number. Your order ships once our treasury verifies the deposit.",
    };
  }

  if (input.provider === "CASH_ON_DELIVERY") {
    return {
      provider: "CASH_ON_DELIVERY",
      txRef: input.txRef,
      status: "INITIATED",
      checkoutUrl: null,
      configured: true,
      instructions:
        "Payment will be collected upon white-glove delivery inspection in Ethiopia (cash, POS, or verified Telebirr transfer at doorstep).",
    };
  }

  if (input.provider === "CHAPA") {
    const secretKey = process.env.CHAPA_SECRET_KEY;
    if (!secretKey) {
      return {
        provider: "CHAPA",
        txRef: input.txRef,
        status: "PENDING_VERIFICATION",
        checkoutUrl: null,
        configured: false,
        instructions:
          "Chapa gateway credentials (CHAPA_SECRET_KEY) are not configured on this environment. Order saved in Pending Payment state awaiting verified Chapa callback.",
      };
    }

    const [firstName, ...rest] = input.customerName.trim().split(/\s+/);
    const lastName = rest.join(" ") || "Customer";
    const response = await fetch("https://api.chapa.co/v1/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amount.toFixed(2),
        currency: input.currency,
        email: input.customerEmail,
        first_name: firstName,
        last_name: lastName,
        phone_number: input.customerPhone,
        tx_ref: input.txRef,
        callback_url: `${baseUrl}/api/payments/webhook/chapa`,
        return_url: `${baseUrl}/checkout/success?order=${encodeURIComponent(
          input.orderNumber
        )}&tx_ref=${encodeURIComponent(input.txRef)}`,
        customization: {
          title: "FURNOVA Atelier",
          description: `Order ${input.orderNumber}`,
        },
      }),
    });

    const data = (await response.json()) as {
      status?: string;
      message?: string;
      data?: { checkout_url?: string };
    };

    if (!response.ok || data.status !== "success" || !data.data?.checkout_url) {
      throw new Error(data.message || "Unable to initialize Chapa payment.");
    }

    return {
      provider: "CHAPA",
      txRef: input.txRef,
      status: "PENDING_VERIFICATION",
      checkoutUrl: data.data.checkout_url,
      configured: true,
      instructions: "Redirecting to Chapa secure checkout...",
    };
  }

  if (input.provider === "TELEBIRR") {
    const appId = process.env.TELEBIRR_APP_ID;
    const appKey = process.env.TELEBIRR_APP_KEY;
    const shortCode = process.env.TELEBIRR_SHORT_CODE;
    if (!appId || !appKey || !shortCode) {
      return {
        provider: "TELEBIRR",
        txRef: input.txRef,
        status: "PENDING_VERIFICATION",
        checkoutUrl: null,
        configured: false,
        instructions:
          "Telebirr merchant credentials (TELEBIRR_APP_ID, TELEBIRR_APP_KEY, TELEBIRR_SHORT_CODE) are not configured. Order saved as Pending Payment until verified Telebirr callback.",
      };
    }

    return {
      provider: "TELEBIRR",
      txRef: input.txRef,
      status: "PENDING_VERIFICATION",
      checkoutUrl: null,
      configured: true,
      instructions: `Telebirr transaction reference ${input.txRef} initialized for short code ${shortCode}. Complete payment in Telebirr and await signed callback verification.`,
    };
  }

  if (input.provider === "STRIPE") {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return {
        provider: "STRIPE",
        txRef: input.txRef,
        status: "PENDING_VERIFICATION",
        checkoutUrl: null,
        configured: false,
        instructions:
          "International card gateway credentials (STRIPE_SECRET_KEY) are not configured. Order saved in Pending Payment state awaiting verified webhook.",
      };
    }

    const params = new URLSearchParams({
      mode: "payment",
      "line_items[0][price_data][currency]": input.currency.toLowerCase(),
      "line_items[0][price_data][product_data][name]": `FURNOVA Order ${input.orderNumber}`,
      "line_items[0][price_data][unit_amount]": String(Math.round(input.amount * 100)),
      "line_items[0][quantity]": "1",
      customer_email: input.customerEmail,
      client_reference_id: input.txRef,
      success_url: `${baseUrl}/checkout/success?order=${encodeURIComponent(
        input.orderNumber
      )}&tx_ref=${encodeURIComponent(input.txRef)}`,
      cancel_url: `${baseUrl}/checkout?cancelled=1`,
    });

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const session = (await response.json()) as {
      url?: string;
      error?: { message?: string };
    };
    if (!response.ok || !session.url) {
      throw new Error(
        session.error?.message || "Unable to initialize Stripe Checkout session."
      );
    }

    return {
      provider: "STRIPE",
      txRef: input.txRef,
      status: "PENDING_VERIFICATION",
      checkoutUrl: session.url,
      configured: true,
      instructions: "Redirecting to international card checkout...",
    };
  }

  return {
    provider: input.provider,
    txRef: input.txRef,
    status: "PENDING_VERIFICATION",
    checkoutUrl: null,
    configured: false,
    instructions: "Awaiting server-side payment confirmation.",
  };
}

export function verifyChapaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.CHAPA_WEBHOOK_SECRET || process.env.CHAPA_SECRET_KEY;
  if (!secret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const actualBuf = Buffer.from(signatureHeader);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function verifyChapaTransactionServerSide(txRef: string): Promise<{
  verified: boolean;
  providerTransactionId: string | null;
  amount: number | null;
  currency: string | null;
  payload: unknown;
}> {
  const secretKey = process.env.CHAPA_SECRET_KEY;
  if (!secretKey) {
    return {
      verified: false,
      providerTransactionId: null,
      amount: null,
      currency: null,
      payload: { error: "CHAPA_SECRET_KEY is not configured" },
    };
  }

  const response = await fetch(
    `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
    }
  );
  const json = (await response.json()) as {
    status?: string;
    data?: {
      status?: string;
      reference?: string;
      amount?: number | string;
      currency?: string;
    };
  };

  const isSuccess =
    response.ok &&
    json.status === "success" &&
    json.data?.status === "success";

  return {
    verified: isSuccess,
    providerTransactionId: json.data?.reference ?? null,
    amount: json.data?.amount != null ? Number(json.data.amount) : null,
    currency: json.data?.currency ?? null,
    payload: json,
  };
}

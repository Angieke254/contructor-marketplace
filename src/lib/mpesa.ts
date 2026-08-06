// M-Pesa Daraja client. Server-only.
//
// Wraps two Daraja calls we use in Week 6:
//   1. OAuth  → short-lived access token from consumer key + secret
//   2. STK Push → prompts the customer's phone to enter their PIN
//
// The callback (Daraja POSTs the result back to us) lives in its own API
// route — see src/app/api/payments/callback/route.ts. It does not import
// this file because it doesn't need a fresh STK request, only the row
// update.
//
// Reference: https://developer.safaricom.co.ke/APIs/MpesaExpressQuery

import "server-only";

// ---------- Config ----------

type DarajaConfig = {
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  // Public URL of this app, used to build the callback URL.
  baseUrl2: string;
};

let cachedConfig: DarajaConfig | null = null;

/**
 * Read Daraja config from env. Throws if anything required is missing.
 * Caches the result so we don't re-read env on every call.
 */
export function getDarajaConfig(): DarajaConfig {
  if (cachedConfig) return cachedConfig;

  const baseUrl = process.env.DARAJA_BASE_URL;
  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const baseUrl2 = process.env.BASE_URL;

  const missing = [
    ["DARAJA_BASE_URL", baseUrl],
    ["DARAJA_CONSUMER_KEY", consumerKey],
    ["DARAJA_CONSUMER_SECRET", consumerSecret],
    ["DARAJA_SHORTCODE", shortcode],
    ["DARAJA_PASSKEY", passkey],
    ["BASE_URL", baseUrl2],
  ].filter(([, v]) => !v);

  if (missing.length > 0) {
    const names = missing.map(([k]) => k).join(", ");
    throw new Error(
      `Missing required M-Pesa Daraja env vars: ${names}. ` +
        "See .env.example for the full list.",
    );
  }

  cachedConfig = {
    baseUrl: baseUrl!,
    consumerKey: consumerKey!,
    consumerSecret: consumerSecret!,
    shortcode: shortcode!,
    passkey: passkey!,
    baseUrl2: baseUrl2!,
  };
  return cachedConfig;
}

/** Test helper: clears the config cache (used by smoke tests). */
export function _resetDarajaConfigCache(): void {
  cachedConfig = null;
  cachedToken = null;
}

// ---------- OAuth ----------

type CachedToken = { token: string; expiresAt: number };
let cachedToken: CachedToken | null = null;

/**
 * Get a Daraja OAuth access token. Caches it until 60s before expiry.
 *
 * POST https://{base}/oauth/v1/generate?grant_type=client_credentials
 *   Authorization: Basic base64(consumerKey:consumerSecret)
 *
 * Response: { access_token, expires_in }
 */
export async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const { baseUrl, consumerKey, consumerSecret } = getDarajaConfig();
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  const res = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    { method: "GET", headers: { Authorization: `Basic ${auth}` } },
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Daraja OAuth failed: ${res.status} ${body}`);
  }

  const json = (await res.json()) as { access_token: string; expires_in: string };
  // expires_in is a string number of seconds (usually "3599").
  const ttlMs = Math.max(60_000, (parseInt(json.expires_in, 10) || 3600) * 1000);

  cachedToken = { token: json.access_token, expiresAt: Date.now() + ttlMs - 60_000 };
  return cachedToken.token;
}

// ---------- Password + timestamp ----------

/**
 * Build the STK Push password: base64(shortcode + passkey + timestamp).
 * Timestamp is YYYYMMDDHHmmss in EAT (UTC+3). Daraja expects this exact
 * format on both the password and the request body's `Timestamp` field.
 */
export function buildStkPassword(timestamp: string, shortcode: string, passkey: string): string {
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

export function nowDarajaTimestamp(now: Date = new Date()): string {
  // EAT = UTC+3, no DST. Convert manually so we don't depend on the host TZ.
  const eat = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return (
    eat.getUTCFullYear().toString() +
    pad(eat.getUTCMonth() + 1) +
    pad(eat.getUTCDate()) +
    pad(eat.getUTCHours()) +
    pad(eat.getUTCMinutes()) +
    pad(eat.getUTCSeconds())
  );
}

// ---------- Phone formatting ----------

/**
 * Normalize a Kenyan phone number to the 2547XXXXXXXX format Daraja wants.
 * Accepts: 0712345678, +254712345678, 254712345678. Throws on anything else.
 */
export function normalizeKenyanPhone(input: string): string {
  const trimmed = input.trim().replace(/[\s\-()]/g, "");
  let digits = trimmed.startsWith("+") ? trimmed.slice(1) : trimmed;
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  if (!/^254(7|1)\d{8}$/.test(digits)) {
    throw new Error(
      `Invalid Kenyan phone number: "${input}". Expected 07XXXXXXXX or +2547XXXXXXXX.`,
    );
  }
  return digits;
}

// ---------- STK Push ----------

export type StkPushInput = {
  phone: string; // already normalized to 2547XXXXXXXX
  amount: number; // whole-number KSh
  // AccountReference shown to the customer on the phone prompt (max 12 chars).
  accountRef: string;
  transactionDesc: string;
};

export type StkPushSuccess = {
  ok: true;
  checkoutRequestId: string;
  merchantRequestId: string;
  customerMessage: string;
};

export type StkPushError = {
  ok: false;
  // Daraja's responseCode / ResponseDescription; we surface these to the UI.
  code?: string;
  description?: string;
  // For unexpected errors (network, 5xx), we use this generic message.
  message?: string;
};

export type StkPushResult = StkPushSuccess | StkPushError;

/**
 * Initiate an STK Push. The customer's phone will pop a prompt to enter
 * their M-Pesa PIN. Daraja will then POST the result to our callback URL.
 *
 * Reference: https://developer.safaricom.co.ke/APIs/MpesaExpressSimulate
 */
export async function stkPush(input: StkPushInput): Promise<StkPushResult> {
  const cfg = getDarajaConfig();
  const token = await getAccessToken();
  const timestamp = nowDarajaTimestamp();
  const password = buildStkPassword(timestamp, cfg.shortcode, cfg.passkey);

  const body = {
    BusinessShortCode: cfg.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(input.amount),
    PartyA: input.phone,
    PartyB: cfg.shortcode,
    PhoneNumber: input.phone,
    CallBackURL: `${cfg.baseUrl2}/api/payments/callback`,
    AccountReference: input.accountRef.slice(0, 12),
    TransactionDesc: input.transactionDesc.slice(0, 13),
  };

  const res = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  // Daraja returns 200 with a JSON body that has either a CheckoutRequestID
  // (success) or an error envelope. We don't 4xx on this path.
  const json = (await res.json().catch(() => ({}))) as {
    CheckoutRequestID?: string;
    MerchantRequestID?: string;
    CustomerMessage?: string;
    ResponseCode?: string;
    ResponseDescription?: string;
    errorCode?: string;
    errorMessage?: string;
  };

  if (json.CheckoutRequestID) {
    return {
      ok: true,
      checkoutRequestId: json.CheckoutRequestID,
      merchantRequestId: json.MerchantRequestID ?? "",
      customerMessage: json.CustomerMessage ?? "Check your phone to complete payment.",
    };
  }

  return {
    ok: false,
    code: json.ResponseCode ?? json.errorCode,
    description: json.ResponseDescription ?? json.errorMessage,
    message: !res.ok
      ? `Daraja STK push HTTP ${res.status}`
      : undefined,
  };
}

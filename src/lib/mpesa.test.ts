import { describe, expect, it, beforeEach } from "vitest";
import {
  buildStkPassword,
  normalizeKenyanPhone,
  nowDarajaTimestamp,
  _resetDarajaConfigCache,
} from "./mpesa";

describe("normalizeKenyanPhone", () => {
  it("accepts 07XXXXXXXX and returns 2547XXXXXXXX", () => {
    expect(normalizeKenyanPhone("0712345678")).toBe("254712345678");
  });

  it("accepts +2547XXXXXXXX", () => {
    expect(normalizeKenyanPhone("+254712345678")).toBe("254712345678");
  });

  it("accepts 2547XXXXXXXX without prefix", () => {
    expect(normalizeKenyanPhone("254712345678")).toBe("254712345678");
  });

  it("accepts 011XXXXXXX (Safaricom landline/other prefixes)", () => {
    expect(normalizeKenyanPhone("0112345678")).toBe("254112345678");
  });

  it("strips spaces, dashes, and parentheses", () => {
    expect(normalizeKenyanPhone("0712 345 678")).toBe("254712345678");
    expect(normalizeKenyanPhone("0712-345-678")).toBe("254712345678");
    expect(normalizeKenyanPhone("(0712) 345-678")).toBe("254712345678");
  });

  it("rejects numbers that aren't Kenyan mobile/landline", () => {
    expect(() => normalizeKenyanPhone("0612345678")).toThrow(/Invalid Kenyan/);
    expect(() => normalizeKenyanPhone("+254612345678")).toThrow(/Invalid Kenyan/);
    expect(() => normalizeKenyanPhone("712345678")).toThrow(/Invalid Kenyan/);
    expect(() => normalizeKenyanPhone("not a number")).toThrow(/Invalid Kenyan/);
    expect(() => normalizeKenyanPhone("")).toThrow(/Invalid Kenyan/);
  });

  it("trims whitespace", () => {
    expect(normalizeKenyanPhone("  0712345678  ")).toBe("254712345678");
  });
});

describe("buildStkPassword", () => {
  it("base64-encodes shortcode + passkey + timestamp", () => {
    const password = buildStkPassword("20260101120000", "174379", "secret");
    const expected = Buffer.from("174379" + "secret" + "20260101120000").toString("base64");
    expect(password).toBe(expected);
  });

  it("is deterministic", () => {
    const a = buildStkPassword("20260101120000", "174379", "secret");
    const b = buildStkPassword("20260101120000", "174379", "secret");
    expect(a).toBe(b);
  });

  it("changes when any input changes", () => {
    const base = buildStkPassword("20260101120000", "174379", "secret");
    expect(buildStkPassword("20260101120001", "174379", "secret")).not.toBe(base);
    expect(buildStkPassword("20260101120000", "174380", "secret")).not.toBe(base);
    expect(buildStkPassword("20260101120000", "174379", "other")).not.toBe(base);
  });
});

describe("nowDarajaTimestamp", () => {
  it("formats as YYYYMMDDHHmmss", () => {
    const ts = nowDarajaTimestamp();
    expect(ts).toMatch(/^\d{14}$/);
  });

  it("reflects EAT (UTC+3) regardless of host TZ", () => {
    // Pick a UTC instant that crosses an EAT hour boundary.
    // 2026-01-01T00:00:00Z = 2026-01-01T03:00:00 EAT
    const fixed = new Date("2026-01-01T00:00:00.000Z");
    expect(nowDarajaTimestamp(fixed)).toBe("20260101030000");
  });

  it("pads single-digit components", () => {
    const fixed = new Date("2026-01-01T00:00:00.000Z"); // EAT 03:00:00
    expect(nowDarajaTimestamp(fixed)).toBe("20260101030000");
  });
});

describe("getDarajaConfig (env validation)", () => {
  beforeEach(() => {
    _resetDarajaConfigCache();
    delete process.env.DARAJA_BASE_URL;
    delete process.env.DARAJA_CONSUMER_KEY;
    delete process.env.DARAJA_CONSUMER_SECRET;
    delete process.env.DARAJA_SHORTCODE;
    delete process.env.DARAJA_PASSKEY;
    delete process.env.BASE_URL;
  });

  it("throws when any required env var is missing", async () => {
    process.env.DARAJA_BASE_URL = "https://sandbox.safaricom.co.ke";
    process.env.DARAJA_CONSUMER_KEY = "k";
    process.env.DARAJA_CONSUMER_SECRET = "s";
    // shortcode, passkey, BASE_URL missing
    const { getDarajaConfig } = await import("./mpesa");
    _resetDarajaConfigCache();
    expect(() => getDarajaConfig()).toThrow(/DARAJA_SHORTCODE/);
  });

  it("returns a config object when all required env vars are set", async () => {
    process.env.DARAJA_BASE_URL = "https://sandbox.safaricom.co.ke";
    process.env.DARAJA_CONSUMER_KEY = "k";
    process.env.DARAJA_CONSUMER_SECRET = "s";
    process.env.DARAJA_SHORTCODE = "174379";
    process.env.DARAJA_PASSKEY = "p";
    process.env.BASE_URL = "https://example.ngrok.app";
    const { getDarajaConfig } = await import("./mpesa");
    _resetDarajaConfigCache();
    const cfg = getDarajaConfig();
    expect(cfg.shortcode).toBe("174379");
    expect(cfg.baseUrl2).toBe("https://example.ngrok.app");
  });
});
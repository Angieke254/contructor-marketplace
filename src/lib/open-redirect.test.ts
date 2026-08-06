import { describe, expect, it } from "vitest";

// Pure-function validator used by LoginForm. Extracted so we can test it
// without booting React. Keep behavior in sync with the helper in
// src/components/auth/LoginForm.tsx.

function safeCallbackUrl(raw: string | null | undefined): string {
  if (!raw) return "/dashboard";
  // Must be a same-origin relative path. Reject:
  //  - absolute URLs (http://evil.com, https://evil.com)
  //  - protocol-relative URLs (//evil.com) — `//` is a valid relative
  //    path that resolves to the current origin in browsers, but it can
  //    still let attackers host content on their own origin via
  //    malformed URL parsers. Reject to be safe.
  //  - anything containing CR/LF or scheme-like prefixes
  //  - javascript:, data:, vbscript: URIs
  if (raw.length > 2048) return "/dashboard";
  if (/[\r\n\0]/.test(raw)) return "/dashboard";
  if (!raw.startsWith("/")) return "/dashboard";
  if (raw.startsWith("//")) return "/dashboard";
  if (raw.startsWith("/\\")) return "/dashboard";
  return raw;
}

describe("safeCallbackUrl", () => {
  it("falls back to /dashboard for missing input", () => {
    expect(safeCallbackUrl(null)).toBe("/dashboard");
    expect(safeCallbackUrl(undefined)).toBe("/dashboard");
    expect(safeCallbackUrl("")).toBe("/dashboard");
  });

  it("accepts plain relative paths", () => {
    expect(safeCallbackUrl("/dashboard")).toBe("/dashboard");
    expect(safeCallbackUrl("/admin/users?tab=2")).toBe("/admin/users?tab=2");
    expect(safeCallbackUrl("/jobs/abc-123/edit")).toBe("/jobs/abc-123/edit");
    expect(safeCallbackUrl("/client/jobs/new")).toBe("/client/jobs/new");
  });

  it("rejects absolute URLs", () => {
    expect(safeCallbackUrl("https://evil.example/fake-dashboard")).toBe("/dashboard");
    expect(safeCallbackUrl("http://localhost:3001/login")).toBe("/dashboard");
    expect(safeCallbackUrl("HTTPS://EVIL.EXAMPLE/")).toBe("/dashboard");
  });

  it("rejects protocol-relative URLs", () => {
    expect(safeCallbackUrl("//evil.example/path")).toBe("/dashboard");
    expect(safeCallbackUrl("//evil.com")).toBe("/dashboard");
  });

  it("rejects javascript: and data: scheme URIs", () => {
    expect(safeCallbackUrl("javascript:alert(1)")).toBe("/dashboard");
    expect(safeCallbackUrl("data:text/html,<script>alert(1)</script>")).toBe("/dashboard");
    expect(safeCallbackUrl("vbscript:msgbox(1)")).toBe("/dashboard");
  });

  it("rejects control characters and oversize strings", () => {
    expect(safeCallbackUrl("/foo\rbar")).toBe("/dashboard");
    expect(safeCallbackUrl("/foo\nbar")).toBe("/dashboard");
    expect(safeCallbackUrl("/foo\0bar")).toBe("/dashboard");
    expect(safeCallbackUrl("/" + "x".repeat(3000))).toBe("/dashboard");
  });

  it("rejects backslash-spoofed URLs (/\\evil.com)", () => {
    expect(safeCallbackUrl("/\\evil.com")).toBe("/dashboard");
  });

  it("rejects paths that don't start with /", () => {
    expect(safeCallbackUrl("dashboard")).toBe("/dashboard");
    expect(safeCallbackUrl("foo/bar")).toBe("/dashboard");
  });
});
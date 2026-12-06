import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  buildOAuthRedirect,
  formatTokenCount,
  isAdminEmail,
  parseAdminEmails,
  quotaExceededMessage,
  safeNextPath,
} from "../lib/auth-shared";

describe("quotaExceededMessage", () => {
  it("mentions the admin reset and developer contact", () => {
    const message = quotaExceededMessage();
    assert.match(message, /Usage limit reached/i);
    assert.match(message, /admin to reset/i);
    assert.match(message, /contact the developer/i);
  });

  it("appends a contact email when configured", () => {
    assert.match(quotaExceededMessage("dev@example.com"), /dev@example\.com/);
  });

  it("does not append an empty contact email", () => {
    assert.doesNotMatch(quotaExceededMessage("   "), /\(\s*\)/);
  });
});

describe("admin emails", () => {
  it("parses a comma-separated allow-list", () => {
    assert.deepEqual(parseAdminEmails(" A@Example.com, b@example.com ,, "), [
      "a@example.com",
      "b@example.com",
    ]);
  });

  it("matches case-insensitively", () => {
    const admins = parseAdminEmails("owner@example.com");
    assert.equal(isAdminEmail("Owner@Example.com", admins), true);
    assert.equal(isAdminEmail("someone@example.com", admins), false);
    assert.equal(isAdminEmail(null, admins), false);
  });
});

describe("OAuth redirects", () => {
  it("only allows same-origin path redirects", () => {
    assert.equal(safeNextPath("/app"), "/app");
    assert.equal(safeNextPath("/dashboard?tab=latency"), "/dashboard?tab=latency");
    assert.equal(safeNextPath("https://evil.example"), "/app");
    assert.equal(safeNextPath("//evil.example"), "/app");
    assert.equal(safeNextPath(undefined), "/app");
  });

  it("builds the callback URL with an encoded next path", () => {
    assert.equal(
      buildOAuthRedirect("http://localhost:3000/", "/app"),
      "http://localhost:3000/auth/callback?next=%2Fapp"
    );
  });
});

describe("formatTokenCount", () => {
  it("formats thousands and millions compactly", () => {
    assert.equal(formatTokenCount(999), "999");
    assert.equal(formatTokenCount(1500), "1.5k");
    assert.equal(formatTokenCount(2_000_000), "2M");
  });

  it("guards against invalid values", () => {
    assert.equal(formatTokenCount(Number.NaN), "0");
    assert.equal(formatTokenCount(-5), "0");
  });
});

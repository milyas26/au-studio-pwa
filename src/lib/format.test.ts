import { setUiLanguage } from "../../../app/src/lib/ui-language.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { timeAgo } from "./format.ts";

const now = Date.parse("2026-12-16T12:00:00Z");
const ago = (ms: number) => new Date(now - ms).toISOString();

test("timeAgo speaks plain Indonesian", () => {
  assert.equal(timeAgo(ago(10_000), now), "baru saja");
  assert.equal(timeAgo(ago(5 * 60_000), now), "5 menit lalu");
  assert.equal(timeAgo(ago(3 * 3600_000), now), "3 jam lalu");
  assert.equal(timeAgo(ago(26 * 3600_000), now), "kemarin");
  assert.equal(timeAgo(ago(3 * 86400_000), now), "3 hari lalu");
  assert.equal(timeAgo(undefined, now), "");
  assert.equal(timeAgo("nope", now), "");
});

test("Lite uses the same language as the shared editors", async () => {
  await setUiLanguage("en");
  assert.equal(timeAgo(ago(10_000), now), "just now");
  assert.equal(timeAgo(ago(5 * 60_000), now), "5 min ago");
  assert.equal(timeAgo(ago(26 * 3600_000), now), "yesterday");
  await setUiLanguage("id");
  assert.equal(timeAgo(ago(10_000), now), "baru saja");
});

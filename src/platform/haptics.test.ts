import { test } from "node:test";
import assert from "node:assert/strict";
import { playsAfter, safariTicks, starts } from "./haptics.ts";

test("a tap and what it did give one vibration, the stronger one", () => {
  const tap = { kind: "light", at: 1000 } as const;
  assert.equal(playsAfter("light", null, 0), true);
  assert.equal(playsAfter("select", tap, 1050), false);
  assert.equal(playsAfter("light", tap, 1050), false);
  assert.equal(playsAfter("success", tap, 1050), true);
  assert.equal(playsAfter("select", tap, 1200), true);
});

test("a pattern becomes single ticks at the start of each vibration", () => {
  assert.deepEqual(starts([15]), [0]);
  assert.deepEqual(starts([30, 60, 30, 60, 40]), [0, 90, 180]);
});

test("Safari ticks from 17.4 until 26.4", () => {
  const ua = (v: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${v}Mobile/15E148 Safari/604.1`;
  assert.deepEqual(["17.3", "17.4", "18.6", "26.4", "26.5", "27.0"].map((v) => safariTicks(ua(`Version/${v} `))), [false, true, true, true, false, false]);
  assert.equal(safariTicks(ua("")), false);
});

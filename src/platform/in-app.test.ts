import { test } from "node:test";
import assert from "node:assert/strict";
import { browserLink, inAppOs } from "./in-app.ts";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";

test("in-app browsers are recognised", () => {
  assert.equal(inAppOs(ANDROID, false), "android");
  assert.equal(inAppOs(`${ANDROID} Instagram 361.0.0.46.88 Android`, false), "android");
  assert.equal(inAppOs(`${IPHONE} Mobile/15E148 Instagram 361.0.0.35.82`, false), "ios");
  assert.equal(inAppOs(`${IPHONE} Mobile/15E148 Twitter for iPhone/10.70`, false), "ios");
  assert.equal(inAppOs(`${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1 [FBAN/FBIOS;FBAV/500.0]`, false), "ios");
});

test("real browsers and the home screen are left alone", () => {
  for (const ua of [
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36",
    `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`,
    `${IPHONE} CriOS/143.0.7499.38 Mobile/15E148 Safari/604.1`,
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15",
  ])
    assert.equal(inAppOs(ua, false), null, ua);
  assert.equal(inAppOs(`${IPHONE} Mobile/15E148`, true), null);
});

test("the link opens the same page in the browser", () => {
  const page = "https://go.hubbit.city/w/prj_1/s/scn_2?lang=en";
  assert.equal(
    browserLink("android", page),
    "intent://go.hubbit.city/w/prj_1/s/scn_2?lang=en#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end",
  );
  assert.equal(browserLink("ios", page), `x-safari-${page}`);
});

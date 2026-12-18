import { test } from "node:test";
import assert from "node:assert/strict";
import { parentOf, parse, pathOf, type Route } from "./routes.ts";

const routes: Route[] = [
  { name: "home" },
  { name: "workspace", projectId: "prj_1", tab: "cerita" },
  { name: "workspace", projectId: "prj_1", tab: "karakter" },
  { name: "workspace", projectId: "prj_1", tab: "lainnya" },
  { name: "character", projectId: "prj_1", characterId: "chr_2" },
  { name: "scene", projectId: "prj_1", sceneId: "scn_3" },
  { name: "block", projectId: "prj_1", sceneId: "scn_3", blockId: "blk_4" },
  { name: "plans" },
  { name: "checkout", plan: "pro" },
  { name: "payment", paymentId: "6f1c2a9e-0000-4000-8000-000000000001" },
];

test("every route survives a round trip through its URL", () => {
  for (const route of routes) assert.deepEqual(parse(pathOf(route)), route);
});

test("unknown paths open Beranda", () => {
  assert.deepEqual(parse("/nope"), { name: "home" });
  assert.deepEqual(parse("/w"), { name: "home" });
});

test("ids with odd characters are escaped", () => {
  const route: Route = { name: "scene", projectId: "a/b c", sceneId: "é?" };
  assert.deepEqual(parse(pathOf(route)), route);
});

test("Kembali goes one level up", () => {
  assert.equal(parentOf({ name: "home" }), null);
  assert.deepEqual(parentOf({ name: "block", projectId: "p", sceneId: "s", blockId: "b" }), { name: "scene", projectId: "p", sceneId: "s" });
  assert.deepEqual(parentOf({ name: "scene", projectId: "p", sceneId: "s" }), { name: "workspace", projectId: "p", tab: "cerita" });
  assert.deepEqual(parentOf({ name: "character", projectId: "p", characterId: "c" }), { name: "workspace", projectId: "p", tab: "karakter" });
  assert.deepEqual(parentOf({ name: "workspace", projectId: "p", tab: "lainnya" }), { name: "workspace", projectId: "p", tab: "cerita" });
});

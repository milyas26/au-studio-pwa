import { test } from "node:test";
import assert from "node:assert/strict";
import { leaves, parentOf, parse, pathOf, type Route } from "./routes.ts";

const routes: Route[] = [
  { name: "home" },
  { name: "workspace", projectId: "prj_1", tab: "cerita" },
  { name: "workspace", projectId: "prj_1", tab: "karakter" },
  { name: "workspace", projectId: "prj_1", tab: "aset" },
  { name: "workspace", projectId: "prj_1", tab: "lainnya" },
  { name: "settings", projectId: "prj_1", section: "discord" },
  { name: "character", projectId: "prj_1", characterId: "chr_2" },
  { name: "character", projectId: "prj_1", characterId: "chr_2", part: "ponsel" },
  { name: "scene", projectId: "prj_1", sceneId: "scn_3" },
  { name: "block", projectId: "prj_1", sceneId: "scn_3", blockId: "blk_4" },
  { name: "profile" },
  { name: "plans" },
  { name: "checkout", plan: "pro" },
  { name: "payment", paymentId: "6f1c2a9e-0000-4000-8000-000000000001" },
];

test("every route survives a round trip through its URL", () => {
  for (const route of routes) assert.deepEqual(parse(pathOf(route)), route);
});

test("unknown paths are lost, with Beranda one level up", () => {
  for (const path of ["/nope", "/w", "/ngawur/x", "/w/%E0"]) assert.deepEqual(parse(path), { name: "lost", path });
  assert.deepEqual(parentOf({ name: "lost", path: "/nope" }), { name: "home" });
  assert.deepEqual(parse("/index.html"), { name: "home" });
});

test("an unknown settings page opens tab Lainnya", () => {
  assert.deepEqual(parse("/w/p/atur/nope"), { name: "workspace", projectId: "p", tab: "lainnya" });
  assert.deepEqual(parentOf({ name: "settings", projectId: "p", section: "chat" }), { name: "workspace", projectId: "p", tab: "lainnya" });
});

test("a part of a character goes back to the character; an unknown part opens it", () => {
  const character: Route = { name: "character", projectId: "p", characterId: "c" };
  assert.deepEqual(parentOf({ ...character, part: "akun" }), character);
  assert.deepEqual(parse("/w/p/k/c/nope"), character);
});

test("ids with odd characters are escaped", () => {
  const route: Route = { name: "scene", projectId: "a/b c", sceneId: "é?" };
  assert.deepEqual(parse(pathOf(route)), route);
});

test("Kembali goes one level up", () => {
  assert.equal(parentOf({ name: "home" }), null);
  assert.deepEqual(parentOf({ name: "profile" }), { name: "home" });
  assert.deepEqual(parentOf({ name: "block", projectId: "p", sceneId: "s", blockId: "b" }), { name: "scene", projectId: "p", sceneId: "s" });
  assert.deepEqual(parentOf({ name: "scene", projectId: "p", sceneId: "s" }), { name: "workspace", projectId: "p", tab: "cerita" });
  assert.deepEqual(parentOf({ name: "character", projectId: "p", characterId: "c" }), { name: "workspace", projectId: "p", tab: "karakter" });
  assert.deepEqual(parentOf({ name: "workspace", projectId: "p", tab: "lainnya" }), { name: "workspace", projectId: "p", tab: "cerita" });
});

test("leaving a block's editor or the workspace is told apart from moving inside it", () => {
  const scene: Route = { name: "scene", projectId: "p", sceneId: "s" };
  const block: Route = { name: "block", projectId: "p", sceneId: "s", blockId: "b" };
  const tab: Route = { name: "workspace", projectId: "p", tab: "cerita" };
  assert.equal(leaves(scene, tab), null);
  assert.equal(leaves(scene, block), null);
  assert.equal(leaves(block, block), null);
  assert.deepEqual(leaves(block, scene), { projectId: "p", blockId: "b" });
  assert.deepEqual(leaves(tab, { name: "home" }), { projectId: "p" });
  assert.deepEqual(leaves(block, { name: "plans" }), { projectId: "p" });
  assert.deepEqual(leaves(scene, { ...scene, projectId: "other" }), { projectId: "p" });
  assert.equal(leaves({ name: "home" }, tab), null);
});

// Unit tests for the pure cross-device merge helpers (no browser needed).
// Run with: node --test tests/sync-core.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../sync-core.js");

const day = (n) => `2026-01-${String(n).padStart(2, "0")}`;
const task = (id, extra = {}) => ({ id, text: `Task ${id}`, done: false, due: null, created: day(1), ...extra });
const byId = (list) => Object.fromEntries(list.map((item) => [item.id, item]));

test("base64url helpers round-trip arbitrary bytes", () => {
  for (const length of [1, 2, 16, 32, 65, 100]) {
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i++) bytes[i] = (i * 37 + length * 11) & 0xff;
    const encoded = core.bytesToBase64Url(bytes);
    assert.match(encoded, /^[A-Za-z0-9_-]+$/);
    assert.equal(encoded.includes("="), false);
    assert.deepEqual(Array.from(core.base64UrlToBytes(encoded)), Array.from(bytes));
  }
  assert.throws(() => core.base64UrlToBytes("not base64!!"));
});

test("normalizeTasks drops malformed duplicates and caps the list", () => {
  const list = core.normalizeTasks([
    { id: "a", text: "  hello  ", done: 1, due: "bad", created: day(2) },
    { id: "a", text: "duplicate", done: true, created: day(2) },
    { id: "b", text: "", created: day(2) },
    { id: "bad id", text: "nope", created: day(2) },
    { id: "c", text: "x".repeat(300), done: true, created: day(3) },
    null,
  ]);
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], {
    id: "a",
    text: "hello",
    done: false,
    due: null,
    created: day(2),
  });
  assert.equal(list[1].id, "c");
  assert.equal(list[1].text.length, 120);
  assert.equal(list[1].done, true);
});

test("normalizeStats keeps safe counters and known date keys", () => {
  const stats = core.normalizeStats({
    daily: { "bad-key": 5, [day(1)]: 30, [day(2)]: "12" },
    totalMinutes: -4,
    sessions: 3.6,
    achievements: ["a", "a", "b", 5],
  });
  assert.deepEqual(stats.daily, { [day(1)]: 30, [day(2)]: 12 });
  assert.equal(stats.totalMinutes, 0);
  assert.equal(stats.sessions, 4);
  assert.deepEqual(stats.achievements, ["a", "b"]);
});

test("mergeTasks unions two devices without a common base", () => {
  const local = [task("a", { done: true }), task("b")];
  const remote = [task("a", { done: false }), task("c")];
  const merged = byId(core.mergeTasks(local, remote, null));
  assert.deepEqual(Object.keys(merged).sort(), ["a", "b", "c"]);
  assert.equal(merged.a.done, true);
});

test("mergeTasks performs a 3-way merge and never loses concurrent edits", () => {
  const base = [task("a", { text: "old" }), task("b"), task("c")];
  const local = [
    task("a", { text: "local edit" }),
    // b was deleted locally
    task("c"),
    task("d", { text: "local new" }),
  ];
  const remote = [
    task("a", { text: "old" }),
    task("b", { text: "remote edit" }),
    task("c", { done: true }),
    task("e", { text: "remote new" }),
  ];
  const merged = core.mergeTasks(local, remote, base);
  const map = byId(merged);
  assert.deepEqual(Object.keys(map).sort(), ["a", "b", "c", "d", "e"]);
  assert.equal(map.a.text, "local edit");
  // A remote edit survives a local deletion because the two devices disagreed.
  assert.equal(map.b.text, "remote edit");
  assert.equal(map.c.done, true);
  assert.equal(map.d.text, "local new");
  assert.equal(map.e.text, "remote new");
});

test("mergeTasks respects deletions when the other side did not change the task", () => {
  const base = [task("a"), task("b")];
  // Remote deleted a, local left it alone -> stays deleted.
  assert.deepEqual(core.mergeTasks([task("a"), task("b")], [task("b")], base).map((t) => t.id), ["b"]);
  // Local deleted b, remote left it alone -> stays deleted.
  assert.deepEqual(core.mergeTasks([task("a")], [task("a"), task("b")], base).map((t) => t.id), ["a"]);
});

test("mergeTasks combines changes to different fields of the same task", () => {
  const base = [task("a", { text: "same", due: null })];
  const local = [task("a", { text: "same", due: day(9) })];
  const remote = [task("a", { text: "renamed", due: null, done: true })];
  const merged = core.mergeTasks(local, remote, base)[0];
  assert.equal(merged.text, "renamed");
  assert.equal(merged.due, day(9));
  assert.equal(merged.done, true);
});

test("mergeStats adds concurrent increments on top of the base", () => {
  const base = {
    daily: { [day(1)]: 10 },
    totalMinutes: 10,
    sessions: 1,
    harvests: 0,
    watered: 0,
    tasksDone: 2,
    achievements: ["first"],
  };
  const local = {
    daily: { [day(1)]: 25, [day(2)]: 20 },
    totalMinutes: 45,
    sessions: 2,
    harvests: 1,
    watered: 0,
    tasksDone: 3,
    achievements: ["first", "second"],
  };
  const remote = {
    daily: { [day(1)]: 15, [day(2)]: 10 },
    totalMinutes: 25,
    sessions: 4,
    harvests: 0,
    watered: 2,
    tasksDone: 4,
    achievements: ["second", "third"],
  };
  const merged = core.mergeStats(local, remote, base);
  assert.equal(merged.daily[day(1)], 30);
  assert.equal(merged.daily[day(2)], 30);
  assert.equal(merged.totalMinutes, 60);
  assert.equal(merged.sessions, 5);
  assert.equal(merged.harvests, 1);
  assert.equal(merged.watered, 2);
  assert.equal(merged.tasksDone, 5);
  assert.deepEqual(merged.achievements, ["first", "second", "third"]);
  assert.ok(merged.totalMinutes >= merged.daily[day(1)] + merged.daily[day(2)]);
});

test("mergeStats without a base takes the greatest counters", () => {
  const merged = core.mergeStats(
    { daily: { [day(1)]: 30 }, totalMinutes: 30, sessions: 2, achievements: ["a"] },
    { daily: { [day(1)]: 10, [day(2)]: 40 }, totalMinutes: 80, sessions: 5, achievements: ["b"] }
  );
  assert.equal(merged.daily[day(1)], 30);
  assert.equal(merged.daily[day(2)], 40);
  assert.equal(merged.totalMinutes, 80);
  assert.equal(merged.sessions, 5);
  assert.deepEqual(merged.achievements, ["a", "b"]);
});

test("mergeSettings adopts remote defaults on a new device", () => {
  const defaults = {
    themeMode: "auto",
    accent: "violet",
    focus: 25,
    break: 5,
    skipIntro: false,
    cacheIntro: false,
  };
  const remote = {
    themeMode: "night",
    accent: "ocean",
    focus: 50,
    break: 10,
    skipIntro: true,
    cacheIntro: false,
  };
  // Every local value is still the default -> follow the account's settings.
  const fresh = core.mergeSettings(defaults, remote, null, defaults);
  assert.deepEqual(fresh, remote);
  // A deliberate local choice wins over the remote copy.
  const chosen = { ...defaults, accent: "forest" };
  const merged = core.mergeSettings(chosen, remote, null, defaults);
  assert.equal(merged.accent, "forest");
  assert.equal(merged.themeMode, "night");
});

test("mergeSettings merges per-key changes with a base", () => {
  const base = core.DEFAULT_SYNC_SETTINGS;
  const local = { ...base, accent: "forest" };
  const remote = { ...base, focus: 45, break: 15 };
  const merged = core.mergeSettings(local, remote, base, base);
  assert.equal(merged.accent, "forest");
  assert.equal(merged.focus, 45);
  assert.equal(merged.break, 15);
});

test("normalizeSettingsForSync rejects unsupported values and clamps focus/break", () => {
  const out = core.normalizeSettingsForSync({
    themeMode: "neon",
    accent: "plaid",
    focus: 500,
    break: 0,
    skipIntro: true,
    cacheIntro: "yes",
  });
  assert.deepEqual(out, {
    themeMode: "auto",
    accent: "violet",
    focus: 25,
    break: 5,
    skipIntro: true,
    cacheIntro: false,
  });
});

test("mergeSection dispatches by section and clone is independent", () => {
  const source = { a: 1, nested: { b: 2 } };
  const copy = core.clone(source);
  copy.nested.b = 3;
  assert.equal(source.nested.b, 2);
  assert.deepEqual(
    core.mergeSection("tasks", [task("a")], [], null).map((t) => t.id),
    ["a"]
  );
  assert.deepEqual(core.mergeSection("unknown", source), source);
  const fallback = core.mergeSection("unknown", source);
  fallback.nested.b = 9;
  assert.equal(source.nested.b, 2);
});

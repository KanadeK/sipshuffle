import assert from "node:assert/strict";
import test from "node:test";

import {
  distributeTriangleSequences,
  williamsSequences,
} from "../src/designs.js";
import { allocateBlindCodes, createRandom } from "../src/random.js";

function counts(values) {
  return new Map(values.map((value) => [
    value,
    values.filter((candidate) => candidate === value).length,
  ]));
}

function assertPositionBalance(rows, items) {
  for (let position = 0; position < items.length; position += 1) {
    const positionCounts = counts(rows.map((row) => row[position]));
    assert.deepEqual(
      [...positionCounts.values()],
      items.map(() => rows.length / items.length),
    );
  }
}

function assertCarryoverBalance(rows, items) {
  const pairCounts = new Map();
  for (const row of rows) {
    for (let index = 1; index < row.length; index += 1) {
      const key = `${row[index - 1]}>${row[index]}`;
      pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
    }
  }

  const expected = rows.length * (items.length - 1) /
    (items.length * (items.length - 1));
  for (const before of items) {
    for (const after of items) {
      if (before !== after) {
        assert.equal(pairCounts.get(`${before}>${after}`), expected);
      }
    }
  }
}

test("seeded random values are repeatable and seed-sensitive", () => {
  const first = createRandom("same seed");
  const second = createRandom("same seed");
  const other = createRandom("other seed");
  const values = Array.from({ length: 8 }, () => first());

  assert.deepEqual(values, Array.from({ length: 8 }, () => second()));
  assert.notDeepEqual(values, Array.from({ length: 8 }, () => other()));
});

test("blind-code allocation exhausts the three-digit code space safely", () => {
  const codes = allocateBlindCodes(900, createRandom("all codes"));

  assert.equal(new Set(codes).size, 900);
  assert.ok(codes.every((code) => /^\d{3}$/.test(code)));
  assert.throws(
    () => allocateBlindCodes(901, createRandom("too many")),
    /at most 900 blind codes/,
  );
});

test("triangle sequences use all six patterns and stay as even as possible", () => {
  const rows = distributeTriangleSequences(17, createRandom("triangle"));
  const patternCounts = counts(rows.map((row) => row.join("")));

  assert.deepEqual(
    new Set(patternCounts.keys()),
    new Set(["AAB", "ABA", "BAA", "BBA", "BAB", "ABB"]),
  );
  assert.ok(Math.max(...patternCounts.values()) - Math.min(...patternCounts.values()) <= 1);
  assert.deepEqual(
    rows,
    distributeTriangleSequences(17, createRandom("triangle")),
  );
});

test("even Williams designs use one carryover-balanced Latin square", () => {
  const items = ["A", "B", "C", "D"];
  const rows = williamsSequences(items);

  assert.equal(rows.length, 4);
  assert.ok(rows.every((row) => new Set(row).size === items.length));
  assertPositionBalance(rows, items);
  assertCarryoverBalance(rows, items);
});

test("odd Williams designs use two carryover-balanced Latin squares", () => {
  const items = ["A", "B", "C"];
  const rows = williamsSequences(items);

  assert.equal(rows.length, 6);
  assert.ok(rows.every((row) => new Set(row).size === items.length));
  assertPositionBalance(rows, items);
  assertCarryoverBalance(rows, items);
});

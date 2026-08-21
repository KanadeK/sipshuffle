import { shuffle } from "./random.js";

const TRIANGLE_PATTERNS = [
  ["A", "A", "B"],
  ["A", "B", "A"],
  ["B", "A", "A"],
  ["B", "B", "A"],
  ["B", "A", "B"],
  ["A", "B", "B"],
];

export function distributeTriangleSequences(panelistCount, random) {
  const patterns = shuffle(TRIANGLE_PATTERNS, random);
  return Array.from(
    { length: panelistCount },
    (_, index) => [...patterns[index % patterns.length]],
  );
}

export function williamsSequences(items) {
  const count = items.length;
  if (count < 2) {
    throw new RangeError("A Williams design requires at least two samples.");
  }
  if (new Set(items).size !== count) {
    throw new TypeError("Williams design sample IDs must be unique.");
  }

  if (count === 2) {
    return [[items[0], items[1]], [items[1], items[0]]];
  }

  const generator = [0, 1];
  for (let oneBasedIndex = 3; oneBasedIndex <= count; oneBasedIndex += 1) {
    const direction = oneBasedIndex % 2 === 0 ? -1 : 1;
    generator.push(
      generator.at(-1) + direction * (count + 1 - oneBasedIndex),
    );
  }

  const rows = Array.from({ length: count }, (_, rowIndex) =>
    generator.map((value) => items[(value + rowIndex) % count]));

  if (count % 2 === 1) {
    rows.push(...rows.map((row) => [...row].reverse()));
  }
  return rows;
}

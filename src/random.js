function seedToUint32(seed) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(seed)) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed) {
  let state = seedToUint32(seed);
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(values, random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function allocateBlindCodes(count, random) {
  if (!Number.isInteger(count) || count < 0 || count > 900) {
    throw new RangeError("A study can allocate at most 900 blind codes.");
  }

  const available = Array.from(
    { length: 900 },
    (_, index) => String(index + 100),
  );
  return shuffle(available, random).slice(0, count);
}

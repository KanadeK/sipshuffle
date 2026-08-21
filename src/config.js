const STUDY_FIELDS = new Set([
  "title",
  "type",
  "seed",
  "panelists",
  "samples",
  "prompt",
]);
const SAMPLE_FIELDS = new Set(["id", "label"]);

function requireObject(value, name) {
  if (value === null || Array.isArray(value) || typeof value !== "object") {
    throw new TypeError(`${name} must be an object.`);
  }
}

function requireText(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} must be a non-empty string.`);
  }
  return value.trim();
}

export function validateConfig(input) {
  requireObject(input, "Study");
  for (const field of Object.keys(input)) {
    if (!STUDY_FIELDS.has(field)) {
      throw new TypeError(`Unknown study field: ${field}`);
    }
  }

  const title = requireText(input.title, "title");
  const seed = requireText(input.seed, "seed");
  const prompt = requireText(input.prompt, "prompt");
  if (input.type !== "triangle" && input.type !== "rank") {
    throw new TypeError("type must be triangle or rank.");
  }
  if (!Number.isInteger(input.panelists) || input.panelists < 1 || input.panelists > 200) {
    throw new RangeError("panelists must be an integer from 1 to 200.");
  }
  if (!Array.isArray(input.samples)) {
    throw new TypeError("samples must be an array.");
  }
  if (input.type === "triangle" && input.samples.length !== 2) {
    throw new RangeError("Triangle studies require exactly two samples.");
  }
  if (input.type === "rank" && (input.samples.length < 2 || input.samples.length > 9)) {
    throw new RangeError("Rank studies require from two to nine samples.");
  }

  const samples = input.samples.map((sample, index) => {
    requireObject(sample, `samples[${index}]`);
    for (const field of Object.keys(sample)) {
      if (!SAMPLE_FIELDS.has(field)) {
        throw new TypeError(`Unknown sample field at index ${index}: ${field}`);
      }
    }
    const id = requireText(sample.id, `samples[${index}].id`);
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id)) {
      throw new TypeError(
        `samples[${index}].id must use 1-32 lowercase letters, numbers, _ or -.`,
      );
    }
    return { id, label: requireText(sample.label, `samples[${index}].label`) };
  });

  if (new Set(samples.map((sample) => sample.id)).size !== samples.length) {
    throw new TypeError("Sample IDs must be unique.");
  }

  const servingsPerPanelist = input.type === "triangle" ? 3 : samples.length;
  const servingCount = input.panelists * servingsPerPanelist;
  if (servingCount > 900) {
    throw new RangeError(
      `Study requires ${servingCount} servings; three-digit codes support at most 900.`,
    );
  }

  return {
    title,
    type: input.type,
    seed,
    panelists: input.panelists,
    samples,
    prompt,
  };
}

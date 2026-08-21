import assert from "node:assert/strict";
import test from "node:test";

import { validateConfig } from "../src/config.js";
import { buildPlan, participantProjection } from "../src/plan.js";

const triangleConfig = {
  title: "Roast change check",
  type: "triangle",
  seed: "roast-2026-08",
  panelists: 12,
  samples: [
    { id: "current-roast", label: "Current production roast" },
    { id: "candidate-roast", label: "Candidate production roast" },
  ],
  prompt: "Which coded cup is different from the other two?",
};

test("configuration rejects unknown fields and invalid study shapes", () => {
  assert.throws(
    () => validateConfig({ ...triangleConfig, panellists: 12 }),
    /Unknown study field: panellists/,
  );
  assert.throws(
    () => validateConfig({ ...triangleConfig, samples: triangleConfig.samples.slice(0, 1) }),
    /Triangle studies require exactly two samples/,
  );
  assert.throws(
    () => validateConfig({ ...triangleConfig, panelists: 0 }),
    /panelists must be an integer from 1 to 200/,
  );
});

test("configuration enforces the finite three-digit blind-code boundary", () => {
  const samples = Array.from({ length: 6 }, (_, index) => ({
    id: `sample-${index + 1}`,
    label: `Sample ${index + 1}`,
  }));

  assert.doesNotThrow(() => validateConfig({
    ...triangleConfig,
    type: "rank",
    panelists: 150,
    samples,
  }));
  assert.throws(
    () => validateConfig({
      ...triangleConfig,
      type: "rank",
      panelists: 151,
      samples,
    }),
    /requires 906 servings; three-digit codes support at most 900/,
  );
});

test("triangle plans are deterministic, unique-coded, and fully assigned", () => {
  const plan = buildPlan(triangleConfig);
  const repeated = buildPlan(triangleConfig);
  const allCodes = plan.assignments.flatMap((assignment) =>
    assignment.servings.map((serving) => serving.code));

  assert.deepEqual(plan, repeated);
  assert.equal(plan.assignments.length, 12);
  assert.equal(new Set(allCodes).size, 36);
  assert.ok(allCodes.every((code) => /^\d{3}$/.test(code)));
  for (const assignment of plan.assignments) {
    assert.equal(assignment.servings.length, 3);
    assert.equal(new Set(assignment.servings.map((item) => item.sampleId)).size, 2);
  }
});

test("participant projections are built without host sample truth", () => {
  const projection = participantProjection(buildPlan(triangleConfig));
  const serialized = JSON.stringify(projection);

  assert.equal(projection.panelists.length, 12);
  assert.equal(projection.panelists[0].blindCodes.length, 3);
  for (const sample of triangleConfig.samples) {
    assert.doesNotMatch(serialized, new RegExp(sample.id, "i"));
    assert.doesNotMatch(serialized, new RegExp(sample.label, "i"));
  }
  assert.doesNotMatch(serialized, /sampleId|samples|seed/);
});

test("rank plans report complete and partial Williams blocks", () => {
  const plan = buildPlan({
    ...triangleConfig,
    type: "rank",
    panelists: 8,
    samples: [
      { id: "still", label: "Still water" },
      { id: "light", label: "Light sparkle" },
      { id: "bold", label: "Bold sparkle" },
    ],
    prompt: "Rank the coded samples from most to least refreshing.",
  });

  assert.deepEqual(plan.design, {
    method: "williams",
    sequenceCount: 6,
    completeBlocks: 1,
    remainder: 2,
  });
  assert.equal(plan.assignments.length, 8);
  assert.ok(plan.assignments.every((item) => item.servings.length === 3));
});

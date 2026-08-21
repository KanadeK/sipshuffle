import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzeResponses,
  exactBinomialUpperTail,
} from "../src/analyze.js";
import { buildPlan } from "../src/plan.js";

const triangleConfig = {
  title: "Triangle analysis",
  type: "triangle",
  seed: "analysis-seed",
  panelists: 6,
  samples: [
    { id: "control", label: "Control" },
    { id: "changed", label: "Changed" },
  ],
  prompt: "Select the odd sample.",
};

function oddCode(assignment) {
  const counts = new Map();
  for (const serving of assignment.servings) {
    counts.set(serving.sampleId, (counts.get(serving.sampleId) ?? 0) + 1);
  }
  const oddSample = [...counts].find(([, count]) => count === 1)[0];
  return assignment.servings.find((serving) => serving.sampleId === oddSample).code;
}

test("exact binomial upper tails include the observed result", () => {
  assert.equal(exactBinomialUpperTail(0, 3, 1 / 3), 1);
  assert.ok(Math.abs(exactBinomialUpperTail(6, 6, 1 / 3) - 1 / 729) < 1e-12);
  assert.throws(() => exactBinomialUpperTail(4, 3, 1 / 3), /successes/);
});

test("triangle analysis scores valid codes and reports exact chance probability", () => {
  const plan = buildPlan(triangleConfig);
  const rows = plan.assignments.map((assignment, index) =>
    `${assignment.panelistId},${oddCode(assignment)},${index === 0 ? '"clear, confident"' : ""}`);
  const result = analyzeResponses(
    plan,
    `panelist_id,selected_code,notes\n${rows.join("\n")}\n`,
  );

  assert.equal(result.responses, 6);
  assert.equal(result.correct, 6);
  assert.equal(result.incorrect, 0);
  assert.equal(result.accuracy, 1);
  assert.equal(result.chanceProbability, 1 / 3);
  assert.ok(Math.abs(result.pValue - 1 / 729) < 1e-12);
  assert.equal(result.signalAtFivePercent, true);
});

test("triangle analysis fails on missing rows and unassigned codes", () => {
  const plan = buildPlan(triangleConfig);
  const incomplete = plan.assignments.slice(0, -1).map((assignment) =>
    `${assignment.panelistId},${oddCode(assignment)},`).join("\n");

  assert.throws(
    () => analyzeResponses(plan, `panelist_id,selected_code,notes\n${incomplete}\n`),
    /Expected 6 response rows, received 5/,
  );
  assert.throws(
    () => analyzeResponses(plan, [
      "panelist_id,selected_code,notes",
      ...plan.assignments.map((assignment, index) =>
        `${assignment.panelistId},${index === 0 ? "000" : oddCode(assignment)},`),
      "",
    ].join("\n")),
    /Code 000 was not assigned to P001/,
  );
});

test("rank analysis validates complete code order and summarizes preferences", () => {
  const plan = buildPlan({
    ...triangleConfig,
    type: "rank",
    panelists: 4,
    samples: [
      { id: "one", label: "One" },
      { id: "two", label: "Two" },
      { id: "three", label: "Three" },
      { id: "four", label: "Four" },
    ],
  });
  const preference = ["one", "two", "three", "four"];
  const rows = plan.assignments.map((assignment) => {
    const bySample = new Map(assignment.servings.map((serving) => [serving.sampleId, serving.code]));
    return `${assignment.panelistId},${preference.map((id) => bySample.get(id)).join(">")},`;
  });
  const result = analyzeResponses(
    plan,
    `panelist_id,ranked_codes,notes\n${rows.join("\n")}\n`,
  );

  assert.equal(result.responses, 4);
  assert.deepEqual(result.samples.map((sample) => sample.sampleId), preference);
  assert.deepEqual(result.samples.map((sample) => sample.averageRank), [1, 2, 3, 4]);
  assert.equal(result.samples[0].firstPlaceVotes, 4);
  assert.ok(result.samples.every((sample) => sample.positionBreakdown.length > 0));

  const duplicated = rows[0].split(",")[1].split(">");
  duplicated[1] = duplicated[0];
  assert.throws(
    () => analyzeResponses(plan, [
      "panelist_id,ranked_codes,notes",
      `${plan.assignments[0].panelistId},${duplicated.join(">")},`,
      ...rows.slice(1),
      "",
    ].join("\n")),
    /must rank each assigned code exactly once/,
  );
});

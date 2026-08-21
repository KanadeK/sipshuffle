import assert from "node:assert/strict";
import test from "node:test";

import { buildPlan } from "../src/plan.js";
import { buildAnalysisArtifacts, buildArtifacts } from "../src/render.js";

const hostileConfig = {
  title: "Markup boundary check",
  type: "triangle",
  seed: "escape-check",
  panelists: 6,
  samples: [
    { id: "control", label: "<script>alert('host')</script>" },
    { id: "candidate", label: "=2+2, candidate" },
  ],
  prompt: "Select the coded sample that is different.",
};

test("artifact builder emits a complete deterministic tasting kit", () => {
  const first = buildArtifacts(hostileConfig);
  const second = buildArtifacts(hostileConfig);

  assert.deepEqual(first, second);
  assert.deepEqual([...first.keys()], [
    "host/plan.json",
    "host/pour-sheet.csv",
    "host/host-key.html",
    "participants/ballots.html",
    "participants/responses.csv",
    "receipt.json",
  ]);
  assert.match(first.get("participants/responses.csv"),
    /^panelist_id,selected_code,notes\nP001,,/);
});

test("participant artifacts contain codes but no host truth", () => {
  const artifacts = buildArtifacts(hostileConfig);
  const participantMaterial = [
    artifacts.get("participants/ballots.html"),
    artifacts.get("participants/responses.csv"),
  ].join("\n");

  assert.match(participantMaterial, /P001/);
  assert.match(participantMaterial, /\b\d{3}\b/);
  for (const sample of hostileConfig.samples) {
    assert.doesNotMatch(participantMaterial, new RegExp(sample.id, "i"));
    assert.doesNotMatch(participantMaterial, new RegExp(sample.label, "i"));
  }
});

test("host artifacts escape HTML and neutralize spreadsheet formulas", () => {
  const artifacts = buildArtifacts(hostileConfig);
  const hostHtml = artifacts.get("host/host-key.html");
  const pourCsv = artifacts.get("host/pour-sheet.csv");

  assert.doesNotMatch(hostHtml, /<script>/i);
  assert.match(hostHtml, /&lt;script&gt;alert\(&#39;host&#39;\)&lt;\/script&gt;/);
  assert.match(pourCsv, /"'=2\+2, candidate"/);
});

test("rank response templates request a complete ordered code list", () => {
  const artifacts = buildArtifacts({
    ...hostileConfig,
    type: "rank",
    panelists: 4,
    samples: [
      { id: "one", label: "One" },
      { id: "two", label: "Two" },
      { id: "three", label: "Three" },
      { id: "four", label: "Four" },
    ],
  });

  assert.match(
    artifacts.get("participants/responses.csv"),
    /^panelist_id,ranked_codes,notes\nP001,,/,
  );
  assert.match(
    artifacts.get("participants/ballots.html"),
    /Write every code from best to worst/,
  );
  assert.match(artifacts.get("participants/ballots.html"), /flex-wrap: wrap/);
});

test("analysis artifacts include machine-readable and escaped printable results", () => {
  const plan = buildPlan({
    ...hostileConfig,
    title: "<img src=x onerror=alert(1)>",
  });
  const rows = plan.assignments.map((assignment) => {
    const counts = new Map();
    for (const serving of assignment.servings) {
      counts.set(serving.sampleId, (counts.get(serving.sampleId) ?? 0) + 1);
    }
    const oddSample = [...counts].find(([, count]) => count === 1)[0];
    const oddCode = assignment.servings.find(
      (serving) => serving.sampleId === oddSample,
    ).code;
    return `${assignment.panelistId},${oddCode},`;
  });
  const artifacts = buildAnalysisArtifacts(
    plan,
    `panelist_id,selected_code,notes\n${rows.join("\n")}\n`,
  );

  assert.deepEqual([...artifacts.keys()], ["results.json", "results.html"]);
  assert.equal(JSON.parse(artifacts.get("results.json")).correct, 6);
  assert.match(artifacts.get("results.html"), /Exact upper-tail probability/);
  assert.doesNotMatch(artifacts.get("results.html"), /<img /i);
  assert.match(artifacts.get("results.html"), /&lt;img src=x onerror=alert\(1\)&gt;/);
});

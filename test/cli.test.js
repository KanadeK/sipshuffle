import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "bin", "sipshuffle.js");
const triangleExample = join(root, "examples", "triangle-coffee.json");
const triangleResponses = join(root, "examples", "triangle-coffee.responses.csv");

function run(args) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
}

function temporaryDirectory(t) {
  const directory = mkdtempSync(join(tmpdir(), "sipshuffle-test-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("check validates a real example through the command line", () => {
  const result = run(["check", triangleExample]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Valid triangle study: 12 panelists, 36 servings/);
});

test("build writes the complete kit and remains reproducible", (t) => {
  const temp = temporaryDirectory(t);
  const first = join(temp, "first");
  const second = join(temp, "second");
  const firstRun = run(["build", triangleExample, "--out", first]);
  const secondRun = run(["build", triangleExample, "--out", second]);

  assert.equal(firstRun.status, 0, firstRun.stderr);
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.match(firstRun.stdout, /Built 6 files/);
  assert.equal(
    readFileSync(join(first, "host", "plan.json"), "utf8"),
    readFileSync(join(second, "host", "plan.json"), "utf8"),
  );
  assert.match(readFileSync(join(first, "participants", "ballots.html"), "utf8"), /P012/);
});

test("analyze closes the loop from a generated host plan", (t) => {
  const temp = temporaryDirectory(t);
  const kit = join(temp, "kit");
  const results = join(temp, "results");
  assert.equal(run(["build", triangleExample, "--out", kit]).status, 0);
  const planPath = join(kit, "host", "plan.json");
  const result = run([
    "analyze",
    triangleResponses,
    "--plan",
    planPath,
    "--out",
    results,
  ]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Analyzed 12 responses/);
  assert.equal(JSON.parse(readFileSync(join(results, "results.json"), "utf8")).correct, 9);
});

test("demo builds either bundled study without locating an input file", (t) => {
  const output = join(temporaryDirectory(t), "rank-demo");
  const result = run(["demo", "rank", "--out", output]);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(readFileSync(join(output, "receipt.json"), "utf8")).type, "rank");
});

test("invalid input fails non-zero with a direct boundary error", (t) => {
  const temp = temporaryDirectory(t);
  const invalid = join(temp, "invalid.json");
  writeFileSync(invalid, JSON.stringify({ typo: true }), "utf8");
  const result = run(["check", invalid]);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /sipshuffle: Unknown study field: typo/);
});

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { runCli } from "../src/cli.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const temporaryRoot = await mkdtemp(join(tmpdir(), "sipshuffle-acceptance-"));
const io = { stdout: { write() {} } };

try {
  for (const type of ["triangle", "rank"]) {
    const stem = type === "triangle" ? "triangle-coffee" : "rank-water";
    const kit = join(temporaryRoot, `${type}-kit`);
    const results = join(temporaryRoot, `${type}-results`);
    const configPath = join(root, "examples", `${stem}.json`);
    const responsePath = join(root, "examples", `${stem}.responses.csv`);

    await runCli(["build", configPath, "--out", kit], io);
    await runCli([
      "analyze",
      responsePath,
      "--plan",
      join(kit, "host", "plan.json"),
      "--out",
      results,
    ], io);

    const config = JSON.parse(await readFile(configPath, "utf8"));
    const ballotHtml = await readFile(join(kit, "participants", "ballots.html"), "utf8");
    const visibleBallotText = ballotHtml
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ");
    const participantMaterial = [
      visibleBallotText,
      await readFile(join(kit, "participants", "responses.csv"), "utf8"),
    ].join("\n");
    for (const sample of config.samples) {
      assert.equal(participantMaterial.includes(sample.id), false);
      assert.equal(participantMaterial.includes(sample.label), false);
    }

    const result = JSON.parse(await readFile(join(results, "results.json"), "utf8"));
    if (type === "triangle") {
      assert.equal(result.correct, 9);
      assert.equal(result.responses, 12);
    } else {
      assert.deepEqual(result.samples.map((sample) => sample.sampleId), [
        "bold",
        "light",
        "still",
      ]);
    }
  }
  process.stdout.write("SIPSHUFFLE_ACCEPTANCE=PASS triangle=9/12 rank=bold>light>still\n");
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}

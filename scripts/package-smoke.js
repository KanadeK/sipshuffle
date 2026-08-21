import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const temporaryRoot = mkdtempSync(join(tmpdir(), "sipshuffle-package-"));

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      npm_config_cache: join(temporaryRoot, "npm-cache"),
    },
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result.stdout;
}

function runNpm(args, cwd) {
  if (process.platform === "win32") {
    return run(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", "npm", ...args], cwd);
  }
  return run("npm", args, cwd);
}

try {
  const packageDirectory = join(temporaryRoot, "package");
  const consumerDirectory = join(temporaryRoot, "consumer");
  mkdirSync(packageDirectory);
  mkdirSync(consumerDirectory);

  const packOutput = runNpm([
    "pack",
    "--json",
    "--pack-destination",
    packageDirectory,
  ], root);
  const packageName = JSON.parse(packOutput)[0].filename;
  const packagePath = join(packageDirectory, packageName);
  runNpm(["init", "--yes"], consumerDirectory);
  runNpm([
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    packagePath,
  ], consumerDirectory);

  const installedCli = join(
    consumerDirectory,
    "node_modules",
    "sipshuffle",
    "bin",
    "sipshuffle.js",
  );
  const outputDirectory = join(consumerDirectory, "demo");
  run(process.execPath, [installedCli, "demo", "triangle", "--out", outputDirectory], consumerDirectory);
  const receipt = JSON.parse(readFileSync(join(outputDirectory, "receipt.json"), "utf8"));
  assert.equal(receipt.type, "triangle");
  assert.equal(receipt.panelists, 12);
  process.stdout.write(`SIPSHUFFLE_PACKAGE_SMOKE=PASS package=${packageName}\n`);
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}

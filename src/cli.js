import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { validateConfig } from "./config.js";
import { buildAnalysisArtifacts, buildArtifacts } from "./render.js";

const HELP = `SipShuffle — reproducible blind tasting kits

Usage:
  sipshuffle check <study.json>
  sipshuffle build <study.json> --out <directory>
  sipshuffle analyze <responses.csv> --plan <host/plan.json> --out <directory>
  sipshuffle demo <triangle|rank> --out <directory>
  sipshuffle --help
`;

function parseCommandArguments(args, positionalCount, allowedOptions) {
  const positionals = [];
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument.startsWith("--")) {
      if (!allowedOptions.includes(argument)) {
        throw new TypeError(`Unknown option: ${argument}`);
      }
      if (options[argument] !== undefined) {
        throw new TypeError(`Option supplied more than once: ${argument}`);
      }
      const value = args[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new TypeError(`Option requires a value: ${argument}`);
      }
      options[argument] = value;
      index += 1;
    } else {
      positionals.push(argument);
    }
  }
  if (positionals.length !== positionalCount) {
    throw new TypeError(`Expected ${positionalCount} positional argument(s).`);
  }
  for (const option of allowedOptions) {
    if (options[option] === undefined) {
      throw new TypeError(`Missing required option: ${option}`);
    }
  }
  return { positionals, options };
}

async function readJson(path) {
  const text = await readFile(path, "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new SyntaxError(`Invalid JSON in ${path}: ${error.message}`);
    }
    throw error;
  }
}

async function writeArtifacts(outputDirectory, artifacts) {
  const root = resolve(outputDirectory);
  for (const [relativePath, contents] of artifacts) {
    const target = resolve(root, relativePath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, contents, "utf8");
  }
  return root;
}

function servingCount(config) {
  return config.panelists * (config.type === "triangle" ? 3 : config.samples.length);
}

export async function runCli(args, io = process) {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    io.stdout.write(HELP);
    return;
  }

  const [command, ...commandArgs] = args;
  if (command === "check") {
    const { positionals } = parseCommandArguments(commandArgs, 1, []);
    const config = validateConfig(await readJson(positionals[0]));
    io.stdout.write(
      `Valid ${config.type} study: ${config.panelists} panelists, ${servingCount(config)} servings.\n`,
    );
    return;
  }

  if (command === "build") {
    const { positionals, options } = parseCommandArguments(commandArgs, 1, ["--out"]);
    const artifacts = buildArtifacts(await readJson(positionals[0]));
    const output = await writeArtifacts(options["--out"], artifacts);
    io.stdout.write(`Built ${artifacts.size} files in ${output}.\n`);
    return;
  }

  if (command === "demo") {
    const { positionals, options } = parseCommandArguments(commandArgs, 1, ["--out"]);
    const examples = {
      triangle: new URL("../examples/triangle-coffee.json", import.meta.url),
      rank: new URL("../examples/rank-water.json", import.meta.url),
    };
    const example = examples[positionals[0]];
    if (!example) {
      throw new TypeError("Demo type must be triangle or rank.");
    }
    const artifacts = buildArtifacts(await readJson(example));
    const output = await writeArtifacts(options["--out"], artifacts);
    io.stdout.write(`Built ${positionals[0]} demo with ${artifacts.size} files in ${output}.\n`);
    return;
  }

  if (command === "analyze") {
    const { positionals, options } = parseCommandArguments(
      commandArgs,
      1,
      ["--plan", "--out"],
    );
    const [plan, responses] = await Promise.all([
      readJson(options["--plan"]),
      readFile(positionals[0], "utf8"),
    ]);
    const artifacts = buildAnalysisArtifacts(plan, responses);
    const output = await writeArtifacts(options["--out"], artifacts);
    const result = JSON.parse(artifacts.get("results.json"));
    io.stdout.write(`Analyzed ${result.responses} responses into ${output}.\n`);
    return;
  }

  throw new TypeError(`Unknown command: ${command}`);
}

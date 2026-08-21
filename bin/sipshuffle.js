#!/usr/bin/env node

import { runCli } from "../src/cli.js";

try {
  await runCli(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`sipshuffle: ${error.message}\n`);
  process.exitCode = 1;
}

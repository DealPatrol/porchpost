#!/usr/bin/env node
import { main } from "./cli.js";

const code = await main(process.argv.slice(2), {
  stdout: (t) => process.stdout.write(t),
  stderr: (t) => process.stderr.write(t),
  env: process.env,
});
// serve-mcp keeps running on stdio; only exit for one-shot commands.
if (process.argv[2] !== "serve-mcp" || code !== 0) process.exitCode = code;

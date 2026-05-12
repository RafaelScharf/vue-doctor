#!/usr/bin/env node

import { execFileSync, execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const remotionDir = join(root, "remotion");
const output = join(root, "assets/vue-doctor-demo.mp4");

const run = (command) =>
  execSync(command, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();

const verboseCommand = "node bin/vue-doctor.js fixtures/vue-vite --verbose";
const scoreCommand = "node bin/vue-doctor.js fixtures/vue-vite --score";
const jsonCommand = "node bin/vue-doctor.js fixtures/vue-vite --json --json-compact";

const appVue = readFileSync(join(root, "fixtures/vue-vite/src/App.vue"), "utf8");
const jsonCompact = run(jsonCommand);
const report = JSON.parse(jsonCompact);

const data = {
  generatedAt: new Date().toISOString(),
  commands: {
    verbose: verboseCommand,
    score: scoreCommand,
    json: jsonCommand,
  },
  sourceLines: appVue.split("\n").map((line, index) => ({
    number: index + 1,
    text: line,
  })),
  verboseOutput: run(verboseCommand).split("\n"),
  scoreOutput: run(scoreCommand),
  jsonOutput: jsonCompact,
  summary: report.summary,
  diagnostics: report.diagnostics,
  project: report.projects?.[0]?.project ?? null,
};

mkdirSync(remotionDir, { recursive: true });
writeFileSync(
  join(remotionDir, "demo-data.generated.ts"),
  `export const demoData = ${JSON.stringify(data, null, 2)} as const;\n`,
  "utf8",
);

execFileSync(
  "npx",
  [
    "remotion",
    "render",
    "remotion/index.ts",
    "VueDoctorDemo",
    output,
    "--overwrite",
    "--codec",
    "h264",
    "--pixel-format",
    "yuv420p",
  ],
  {
    cwd: root,
    stdio: "inherit",
  },
);

console.log(`Wrote ${output}`);

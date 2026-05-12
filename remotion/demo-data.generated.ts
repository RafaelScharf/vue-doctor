export const demoData = {
  generatedAt: "pending",
  commands: {
    verbose: "node bin/vue-doctor.js fixtures/vue-vite --verbose",
    score: "node bin/vue-doctor.js fixtures/vue-vite --score",
    json: "node bin/vue-doctor.js fixtures/vue-vite --json --json-compact",
  },
  sourceLines: [],
  verboseOutput: [],
  scoreOutput: "0",
  jsonOutput: "{}",
  summary: {
    errorCount: 0,
    warningCount: 0,
    affectedFileCount: 0,
    totalDiagnosticCount: 0,
    score: 0,
    scoreLabel: "Pending",
  },
  diagnostics: [],
  project: null,
} as const;

import { describe, expect, it } from "vitest";
import { toJsonReport } from "../json-report.js";
import type { DiagnoseResult } from "../types.js";

const result: DiagnoseResult = {
  diagnostics: [
    {
      filePath: "src/App.vue",
      plugin: "vue-doctor",
      rule: "no-eval",
      severity: "error",
      message: "Avoid eval.",
      help: "Do not execute strings as code.",
      line: 2,
      column: 3,
      category: "Security",
    },
  ],
  score: { score: 93, label: "Great" },
  skippedChecks: [],
  project: {
    rootDirectory: "/tmp/app",
    projectName: "app",
    vueVersion: "^3.5.0",
    tailwindVersion: null,
    framework: "vite",
    hasTypeScript: true,
    hasNuxt: false,
    hasPinia: false,
    hasVueRouter: false,
    sourceFileCount: 1,
  },
  elapsedMilliseconds: 10,
};

describe("toJsonReport", () => {
  it("builds a stable report shape", () => {
    const report = toJsonReport(result, { version: "0.1.0" });
    expect(report.schemaVersion).toBe(1);
    expect(report.ok).toBe(true);
    expect(report.summary.errorCount).toBe(1);
    expect(report.projects[0].project.framework).toBe("vite");
  });
});

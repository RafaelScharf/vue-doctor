import { describe, expect, it } from "vitest";
import { calculateScore } from "../score.js";
import type { Diagnostic } from "../types.js";

const diagnostic = (severity: Diagnostic["severity"]): Diagnostic => ({
  filePath: "src/App.vue",
  plugin: "vue-doctor",
  rule: "no-eval",
  severity,
  message: "message",
  help: "help",
  line: 1,
  column: 1,
  category: "Security",
});

describe("calculateScore", () => {
  it("returns a perfect score for clean diagnostics", () => {
    expect(calculateScore([])).toEqual({ score: 100, label: "Great" });
  });

  it("weights errors more than warnings", () => {
    expect(calculateScore([diagnostic("error"), diagnostic("warning")])).toEqual({
      score: 91,
      label: "Great",
    });
  });

  it("labels critical projects", () => {
    expect(calculateScore(Array.from({ length: 8 }, () => diagnostic("error"))).label).toBe("Critical");
  });
});

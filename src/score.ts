import type { Diagnostic, ScoreResult } from "./types.js";

export const calculateScore = (diagnostics: Diagnostic[]): ScoreResult => {
  const errorCount = diagnostics.filter((diagnostic) => diagnostic.severity === "error").length;
  const warningCount = diagnostics.filter((diagnostic) => diagnostic.severity === "warning").length;
  const score = Math.max(0, Math.round(100 - errorCount * 7 - warningCount * 2));
  const label: ScoreResult["label"] = score >= 75 ? "Great" : score >= 50 ? "Needs work" : "Critical";
  return { score, label };
};

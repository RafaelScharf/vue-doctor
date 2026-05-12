import type { Diagnostic, JsonReportSummary, ScoreResult } from "./types.js";
import { calculateScore } from "./score.js";

export const summarizeDiagnostics = (
  diagnostics: Diagnostic[],
  scoreResult: ScoreResult = calculateScore(diagnostics),
): JsonReportSummary => ({
  errorCount: diagnostics.filter((diagnostic) => diagnostic.severity === "error").length,
  warningCount: diagnostics.filter((diagnostic) => diagnostic.severity === "warning").length,
  affectedFileCount: new Set(diagnostics.map((diagnostic) => diagnostic.filePath)).size,
  totalDiagnosticCount: diagnostics.length,
  score: scoreResult.score,
  scoreLabel: scoreResult.label,
});

export type {
  Diagnostic,
  DiffInfo,
  DiagnoseOptions,
  DiagnoseResult,
  FailOnLevel,
  Framework,
  JsonReport,
  JsonReportError,
  JsonReportMode,
  JsonReportProjectEntry,
  JsonReportSummary,
  ProjectInfo,
  ScoreResult,
  VueDoctorConfig,
} from "./types.js";

export { diagnose } from "./scan.js";
export { buildJsonReport, buildJsonReportError, toJsonReport } from "./json-report.js";
export { summarizeDiagnostics } from "./summarize.js";
export { filterSourceFiles, getDiffInfo, getStagedSourceFiles } from "./diff.js";
export { calculateScore } from "./score.js";

import type {
  DiagnoseResult,
  DiffInfo,
  JsonReport,
  JsonReportMode,
  JsonReportProjectEntry,
} from "./types.js";
import { summarizeDiagnostics } from "./summarize.js";

interface BuildJsonReportOptions {
  version: string;
  directory: string;
  mode: JsonReportMode;
  diff?: DiffInfo | null;
  projects: JsonReportProjectEntry[];
  elapsedMilliseconds: number;
}

export const buildJsonReport = (options: BuildJsonReportOptions): JsonReport => {
  const diagnostics = options.projects.flatMap((project) => project.diagnostics);
  return {
    schemaVersion: 1,
    version: options.version,
    ok: true,
    directory: options.directory,
    mode: options.mode,
    diff: options.diff
      ? {
          baseBranch: options.diff.baseBranch,
          currentBranch: options.diff.currentBranch,
          changedFileCount: options.diff.changedFiles.length,
          isCurrentChanges: options.diff.isCurrentChanges,
        }
      : null,
    projects: options.projects,
    diagnostics,
    summary: summarizeDiagnostics(diagnostics),
    elapsedMilliseconds: options.elapsedMilliseconds,
    error: null,
  };
};

export const buildJsonReportError = (options: {
  version: string;
  directory: string;
  mode: JsonReportMode;
  error: unknown;
  elapsedMilliseconds: number;
}): JsonReport => {
  const error = options.error instanceof Error ? options.error : new Error(String(options.error));
  return {
    schemaVersion: 1,
    version: options.version,
    ok: false,
    directory: options.directory,
    mode: options.mode,
    diff: null,
    projects: [],
    diagnostics: [],
    summary: {
      errorCount: 0,
      warningCount: 0,
      affectedFileCount: 0,
      totalDiagnosticCount: 0,
      score: 100,
      scoreLabel: "Great",
    },
    elapsedMilliseconds: options.elapsedMilliseconds,
    error: {
      message: error.message,
      name: error.name,
      chain: [],
    },
  };
};

export const toJsonReport = (
  result: DiagnoseResult,
  options: { version: string; directory?: string; mode?: JsonReportMode },
): JsonReport =>
  buildJsonReport({
    version: options.version,
    directory: options.directory ?? result.project.rootDirectory,
    mode: options.mode ?? "full",
    diff: null,
    projects: [
      {
        directory: result.project.rootDirectory,
        project: result.project,
        diagnostics: result.diagnostics,
        score: result.score,
        skippedChecks: result.skippedChecks,
        elapsedMilliseconds: result.elapsedMilliseconds,
      },
    ],
    elapsedMilliseconds: result.elapsedMilliseconds,
  });

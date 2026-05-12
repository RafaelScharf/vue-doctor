import pc from "picocolors";
import type { Diagnostic, DiagnoseResult } from "./types.js";
import { summarizeDiagnostics } from "./summarize.js";

const bySeverity = (diagnostic: Diagnostic): number => (diagnostic.severity === "error" ? 0 : 1);

export const formatHumanReport = (result: DiagnoseResult, verbose: boolean): string => {
  const summary = summarizeDiagnostics(result.diagnostics, result.score);
  const lines: string[] = [];
  lines.push(`Vue Doctor ${pc.dim(`(${result.project.projectName})`)}`);
  lines.push(`${result.score.score}/100 ${result.score.label}`);
  lines.push(
    `${summary.totalDiagnosticCount} issues (${summary.errorCount} errors, ${summary.warningCount} warnings) across ${summary.affectedFileCount}/${result.project.sourceFileCount} files`,
  );
  lines.push("");

  const diagnostics = [...result.diagnostics].sort(
    (a: Diagnostic, b: Diagnostic) => bySeverity(a) - bySeverity(b),
  );
  const visibleDiagnostics = verbose ? diagnostics : diagnostics.slice(0, 10);
  for (const diagnostic of visibleDiagnostics) {
    const icon = diagnostic.severity === "error" ? pc.red("x") : pc.yellow("!");
    lines.push(`${icon} ${diagnostic.category} ${pc.dim(`${diagnostic.plugin}/${diagnostic.rule}`)}`);
    lines.push(`  ${diagnostic.message}`);
    if (diagnostic.help) lines.push(`  ${pc.dim(diagnostic.help)}`);
    lines.push(`  ${pc.dim(`${diagnostic.filePath}${diagnostic.line ? `:${diagnostic.line}` : ""}`)}`);
    lines.push("");
  }

  if (!verbose && diagnostics.length > visibleDiagnostics.length) {
    lines.push(pc.dim(`Run with --verbose to show ${diagnostics.length - visibleDiagnostics.length} more diagnostics.`));
  }
  if (result.skippedChecks.length > 0) {
    lines.push(pc.yellow(`Skipped checks: ${result.skippedChecks.join(", ")}`));
  }
  return lines.join("\n");
};

export const formatAnnotations = (diagnostics: Diagnostic[]): string =>
  diagnostics
    .map((diagnostic) => {
      const level = diagnostic.severity === "error" ? "error" : "warning";
      const title = `${diagnostic.plugin}/${diagnostic.rule}`.replaceAll(",", "%2C");
      const message = diagnostic.message.replaceAll("\n", "%0A");
      const line = diagnostic.line > 0 ? `,line=${diagnostic.line}` : "";
      return `::${level} file=${diagnostic.filePath}${line},title=${title}::${message}`;
    })
    .join("\n");

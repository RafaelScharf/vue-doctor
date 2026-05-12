import path from "node:path";
import { performance } from "node:perf_hooks";
import { Command } from "commander";
import { installAgentInstructions } from "./agent-installer.js";
import { loadConfigWithSource } from "./config.js";
import { getDiffInfo, getStagedSourceFiles } from "./diff.js";
import { formatAnnotations, formatHumanReport } from "./format.js";
import { buildJsonReport, buildJsonReportError } from "./json-report.js";
import { listWorkspaceProjects } from "./project-discovery.js";
import { diagnose } from "./scan.js";
import { calculateScore } from "./score.js";
import type { FailOnLevel, JsonReportMode, ScanOptions } from "./types.js";

const VERSION = "0.1.0";

interface CliFlags {
  lint?: boolean;
  deadCode?: boolean;
  verbose?: boolean;
  score?: boolean;
  json?: boolean;
  jsonCompact?: boolean;
  yes?: boolean;
  full?: boolean;
  offline?: boolean;
  annotations?: boolean;
  staged?: boolean;
  respectInlineDisables?: boolean;
  project?: string;
  diff?: boolean | string;
  explain?: string;
  why?: string;
  failOn?: string;
}

const validFailOnLevels = new Set(["error", "warning", "none"]);

const shouldFail = (diagnostics: Awaited<ReturnType<typeof diagnose>>["diagnostics"], level: FailOnLevel): boolean => {
  if (level === "none") return false;
  if (level === "warning") return diagnostics.length > 0;
  return diagnostics.some((diagnostic) => diagnostic.severity === "error");
};

const writeJson = (report: unknown, compact: boolean): void => {
  process.stdout.write(`${compact ? JSON.stringify(report) : JSON.stringify(report, null, 2)}\n`);
};

const resolveProjectDirectories = (rootDirectory: string, projectFlag?: string): string[] => {
  if (!projectFlag) return [rootDirectory];
  const requested = new Set(projectFlag.split(",").map((part) => part.trim()).filter(Boolean));
  const projects = listWorkspaceProjects(rootDirectory);
  const matches = projects.filter(
    (project) => requested.has(project.name) || requested.has(path.relative(rootDirectory, project.directory)),
  );
  if (matches.length === 0) {
    throw new Error(`No Vue workspace project matched --project ${projectFlag}.`);
  }
  return matches.map((project) => project.directory);
};

const includePathsForProject = (
  rootDirectory: string,
  projectDirectory: string,
  includePaths: string[] | undefined,
): string[] | undefined => {
  if (!includePaths) return undefined;
  if (projectDirectory === rootDirectory) return includePaths;
  const projectPrefix = path.relative(rootDirectory, projectDirectory);
  return includePaths
    .filter((filePath) => filePath === projectPrefix || filePath.startsWith(`${projectPrefix}/`))
    .map((filePath) => path.relative(projectDirectory, path.resolve(rootDirectory, filePath)));
};

const runExplain = async (directory: string, fileLine: string, options: ScanOptions): Promise<void> => {
  const match = fileLine.match(/^(.+):(\d+)$/);
  if (!match) throw new Error("--explain expects <file:line>");
  const [, filePath, lineText] = match;
  const line = Number(lineText);
  const result = await diagnose(directory, { ...options, includePaths: [filePath], deadCode: false });
  const matches = result.diagnostics.filter(
    (diagnostic) => path.normalize(diagnostic.filePath) === path.normalize(filePath) && diagnostic.line === line,
  );
  if (matches.length === 0) {
    process.stdout.write(`No vue-doctor diagnostics at ${filePath}:${line}.\n`);
    return;
  }
  for (const diagnostic of matches) {
    process.stdout.write(`${diagnostic.plugin}/${diagnostic.rule}: ${diagnostic.message}\n`);
    if (diagnostic.help) process.stdout.write(`${diagnostic.help}\n`);
  }
};

const program = new Command()
  .name("vue-doctor")
  .description("Diagnose Vue codebase health")
  .version(VERSION, "-v, --version", "display the version number");

program
  .command("install")
  .description("install Vue Doctor guidance for coding agents")
  .argument("[directory]", "project directory to install into", ".")
  .option("-y, --yes", "skip prompts")
  .action((directory: string) => {
    const result = installAgentInstructions(directory);
    process.stdout.write(
      `${result.created ? "Created" : "Updated"} ${path.relative(process.cwd(), result.path) || "AGENTS.md"}\n`,
    );
  });

program
  .argument("[directory]", "project directory to scan", ".")
  .option("--lint", "enable linting")
  .option("--no-lint", "skip linting")
  .option("--dead-code", "enable dead code detection")
  .option("--no-dead-code", "skip dead code detection")
  .option("--verbose", "show every diagnostic")
  .option("--score", "output only the score")
  .option("--json", "output a structured JSON report")
  .option("--json-compact", "with --json, emit compact JSON")
  .option("-y, --yes", "skip prompts")
  .option("--full", "force a full scan")
  .option("--project <name>", "select workspace project (reserved for monorepos)")
  .option("--diff [base]", "scan files changed vs a base branch")
  .option("--staged", "scan staged files")
  .option("--offline", "calculate score locally (default in v1)")
  .option("--fail-on <level>", "exit with error code on diagnostics: error, warning, none")
  .option("--annotations", "output GitHub Actions annotations")
  .option("--explain <file:line>", "explain diagnostics at a specific location")
  .option("--why <file:line>", "alias for --explain")
  .option("--respect-inline-disables", "respect inline suppressions")
  .option("--no-respect-inline-disables", "audit mode: ignore inline suppressions")
  .action(async (directory: string, flags: CliFlags) => {
    const start = performance.now();
    const resolvedDirectory = path.resolve(directory);
    let mode: JsonReportMode = "full";

    try {
      const config = loadConfigWithSource(resolvedDirectory)?.config ?? null;
      const failOn = flags.failOn ?? config?.failOn ?? "none";
      const verbose = flags.verbose ?? config?.verbose ?? false;
      const diffFlag = flags.diff ?? config?.diff;

      if (!validFailOnLevels.has(failOn)) {
        throw new Error(`Invalid --fail-on level "${failOn}". Expected error, warning, or none.`);
      }
      if (flags.score && flags.json) throw new Error("Cannot combine --score and --json.");
      if (flags.staged && diffFlag !== undefined) throw new Error("Cannot combine --staged and --diff.");

      const includePaths = flags.staged
        ? getStagedSourceFiles(resolvedDirectory)
        : diffFlag !== undefined && !flags.full
          ? (getDiffInfo(resolvedDirectory, typeof diffFlag === "string" ? diffFlag : "main")?.changedFiles ?? undefined)
          : undefined;
      if (flags.staged) mode = "staged";
      if (diffFlag !== undefined && !flags.full) mode = "diff";

      const scanOptions: ScanOptions = {
        lint: flags.lint,
        deadCode: flags.deadCode,
        verbose,
        includePaths,
        respectInlineDisables: flags.respectInlineDisables,
      };

      const explainTarget = flags.explain ?? flags.why;
      if (explainTarget) {
        await runExplain(resolvedDirectory, explainTarget, scanOptions);
        return;
      }

      const projectDirectories = resolveProjectDirectories(resolvedDirectory, flags.project);
      const results = [];
      for (const projectDirectory of projectDirectories) {
        const projectIncludePaths = includePathsForProject(resolvedDirectory, projectDirectory, includePaths);
        if (includePaths && projectIncludePaths?.length === 0) continue;
        results.push(
          await diagnose(projectDirectory, {
            ...scanOptions,
            includePaths: projectIncludePaths,
          }),
        );
      }
      const diagnostics = results.flatMap((result) => result.diagnostics);
      const score = calculateScore(diagnostics);
      const skippedChecks = [...new Set(results.flatMap((result) => result.skippedChecks))];
      const diffInfo = mode === "diff" ? getDiffInfo(resolvedDirectory, typeof diffFlag === "string" ? diffFlag : "main") : null;

      if (flags.json) {
        writeJson(
          buildJsonReport({
            version: VERSION,
            directory: resolvedDirectory,
            mode,
            diff: diffInfo,
            projects: results.map((result) => ({
                directory: result.project.rootDirectory,
                project: result.project,
                diagnostics: result.diagnostics,
                score: result.score,
                skippedChecks: result.skippedChecks,
                elapsedMilliseconds: result.elapsedMilliseconds,
              })),
            elapsedMilliseconds: performance.now() - start,
          }),
          Boolean(flags.jsonCompact),
        );
      } else if (flags.score) {
        process.stdout.write(`${score.score}\n`);
      } else if (flags.annotations) {
        process.stdout.write(`${formatAnnotations(diagnostics)}\n`);
      } else {
        process.stdout.write(
          `${results.map((result) => formatHumanReport(result, verbose)).join("\n\n")}${
            skippedChecks.length > 0 && results.length > 1 ? `\nSkipped checks: ${skippedChecks.join(", ")}` : ""
          }\n`,
        );
      }

      if (shouldFail(diagnostics, failOn as FailOnLevel)) {
        process.exitCode = 1;
      }
    } catch (error) {
      if (flags.json) {
        writeJson(
          buildJsonReportError({
            version: VERSION,
            directory: resolvedDirectory,
            mode,
            error,
            elapsedMilliseconds: performance.now() - start,
          }),
          Boolean(flags.jsonCompact),
        );
      } else {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`${message}\n`);
      }
      process.exitCode = 1;
    }
  });

program.parseAsync();

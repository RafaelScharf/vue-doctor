import path from "node:path";
import type { DiagnoseResult, ScanOptions, VueDoctorConfig } from "./types.js";
import { loadConfigWithSource, resolveConfigRootDir } from "./config.js";
import { runDeadCode } from "./dead-code-runner.js";
import { filterDiagnostics } from "./filter-diagnostics.js";
import { runLint } from "./lint-runner.js";
import { discoverProject } from "./project-discovery.js";
import { calculateScore } from "./score.js";

export const diagnose = async (
  directory: string,
  options: ScanOptions = {},
): Promise<DiagnoseResult> => {
  const start = performance.now();
  const requestedDirectory = path.resolve(directory);
  const loadedConfig = options.configOverride === undefined ? loadConfigWithSource(requestedDirectory) : null;
  const userConfig: VueDoctorConfig | null =
    options.configOverride === undefined ? (loadedConfig?.config ?? null) : options.configOverride;
  const rootDirectory =
    options.configOverride === undefined
      ? resolveConfigRootDir(loadedConfig, requestedDirectory)
      : requestedDirectory;

  const project = discoverProject(rootDirectory);
  const shouldLint = options.lint ?? userConfig?.lint ?? true;
  const shouldDeadCode = options.deadCode ?? userConfig?.deadCode ?? true;
  const respectInlineDisables =
    options.respectInlineDisables ?? userConfig?.respectInlineDisables ?? true;
  const skippedChecks: string[] = [];

  const lintPromise = shouldLint
    ? runLint({
        rootDirectory,
        project,
        includePaths: options.includePaths,
        userConfig,
        respectInlineDisables,
      }).catch(() => {
        skippedChecks.push("lint");
        return [];
      })
    : Promise.resolve([]);

  const deadCodePromise =
    shouldDeadCode && !options.includePaths?.length
      ? runDeadCode(rootDirectory).catch(() => {
          skippedChecks.push("dead code");
          return [];
        })
      : Promise.resolve([]);

  const diagnostics = filterDiagnostics([...(await lintPromise), ...(await deadCodePromise)], userConfig);
  return {
    diagnostics,
    score: calculateScore(diagnostics),
    skippedChecks,
    project,
    elapsedMilliseconds: performance.now() - start,
  };
};

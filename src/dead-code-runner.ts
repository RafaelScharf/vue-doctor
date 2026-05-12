import fs from "node:fs";
import path from "node:path";
import type { Diagnostic } from "./types.js";
import { isDirectory } from "./utils/fs.js";

interface KnipIssue {
  filePath: string;
  symbol?: string;
}

interface KnipResults {
  issues?: {
    files?: unknown;
    exports?: Record<string, Record<string, KnipIssue>>;
    types?: Record<string, Record<string, KnipIssue>>;
    duplicates?: Record<string, Record<string, KnipIssue>>;
  };
}

const hasNodeModules = (directory: string): boolean => isDirectory(path.join(directory, "node_modules"));

const collectRecordDiagnostics = (
  rootDirectory: string,
  records: Record<string, Record<string, KnipIssue>> | undefined,
  rule: "exports" | "types" | "duplicates",
): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  for (const issues of Object.values(records ?? {})) {
    for (const issue of Object.values(issues)) {
      diagnostics.push({
        filePath: path.relative(rootDirectory, issue.filePath),
        plugin: "knip",
        rule,
        severity: "warning",
        message: `${rule === "duplicates" ? "Duplicate export" : "Unused " + rule.slice(0, -1)}${issue.symbol ? `: ${issue.symbol}` : ""}`,
        help: "Remove unused code or mark the entry as intentionally public in your Knip configuration.",
        line: 0,
        column: 0,
        category: "Dead Code",
      });
    }
  }
  return diagnostics;
};

const collectFileDiagnostics = (rootDirectory: string, files: unknown): Diagnostic[] => {
  const filePaths = new Set<string>();
  if (Array.isArray(files)) {
    for (const filePath of files) if (typeof filePath === "string") filePaths.add(filePath);
  } else if (files instanceof Set) {
    for (const filePath of files) if (typeof filePath === "string") filePaths.add(filePath);
  } else if (files && typeof files === "object") {
    for (const workspace of Object.values(files as Record<string, Record<string, KnipIssue>>)) {
      for (const issue of Object.values(workspace)) filePaths.add(issue.filePath);
    }
  }

  return [...filePaths].map((filePath) => ({
    filePath: path.relative(rootDirectory, filePath),
    plugin: "knip",
    rule: "files",
    severity: "warning" as const,
    message: "Unused file",
    help: "This file is not imported by any other file in the project.",
    line: 0,
    column: 0,
    category: "Dead Code",
  }));
};

export const runDeadCode = async (rootDirectory: string): Promise<Diagnostic[]> => {
  if (!hasNodeModules(rootDirectory)) return [];

  const packageJsonPath = path.join(rootDirectory, "package.json");
  if (!fs.existsSync(packageJsonPath)) return [];

  const [knipModule, sessionModule] = await Promise.all([import("knip"), import("knip/session")]);
  const createOptions = (sessionModule as unknown as {
    createOptions: (input: unknown) => Promise<unknown>;
  }).createOptions;
  const main =
    (knipModule as unknown as { main?: (input: unknown) => Promise<unknown> }).main ??
    (knipModule as unknown as { default: (input: unknown) => Promise<unknown> }).default;
  const options = await createOptions({ cwd: rootDirectory, isShowProgress: false });
  const result = (await main(options)) as KnipResults;
  const issues = result.issues ?? {};

  return [
    ...collectFileDiagnostics(rootDirectory, issues.files),
    ...collectRecordDiagnostics(rootDirectory, issues.exports, "exports"),
    ...collectRecordDiagnostics(rootDirectory, issues.types, "types"),
    ...collectRecordDiagnostics(rootDirectory, issues.duplicates, "duplicates"),
  ];
};

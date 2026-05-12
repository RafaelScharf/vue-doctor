import { spawnSync } from "node:child_process";
import path from "node:path";
import type { DiffInfo } from "./types.js";
import { SOURCE_FILE_PATTERN } from "./utils/fs.js";

const git = (rootDirectory: string, args: string[]): string | null => {
  const result = spawnSync("git", args, { cwd: rootDirectory, encoding: "utf8" });
  if (result.status !== 0) return null;
  return result.stdout.trim();
};

export const filterSourceFiles = (files: string[]): string[] =>
  files.filter((filePath) => SOURCE_FILE_PATTERN.test(filePath));

export const getDiffInfo = (rootDirectory: string, baseBranch = "main"): DiffInfo | null => {
  const currentBranch = git(rootDirectory, ["rev-parse", "--abbrev-ref", "HEAD"]) ?? "HEAD";
  const changedAgainstBase = git(rootDirectory, ["diff", "--name-only", `${baseBranch}...HEAD`]);
  const currentChanges = git(rootDirectory, ["diff", "--name-only"]);
  const changedFiles = filterSourceFiles(
    (changedAgainstBase || currentChanges || "").split("\n").filter(Boolean),
  );
  if (changedFiles.length === 0) return null;
  return {
    currentBranch,
    baseBranch,
    changedFiles,
    isCurrentChanges: !changedAgainstBase && Boolean(currentChanges),
  };
};

export const getStagedSourceFiles = (rootDirectory: string): string[] => {
  const output = git(rootDirectory, ["diff", "--name-only", "--cached"]);
  return filterSourceFiles((output ?? "").split("\n").filter(Boolean)).map((filePath) =>
    path.relative(rootDirectory, path.resolve(rootDirectory, filePath)),
  );
};

import fs from "node:fs";
import path from "node:path";

export const SOURCE_FILE_PATTERN = /\.(vue|m?[jt]sx?|cjs)$/;

export const IGNORED_DIRECTORIES = new Set([
  ".git",
  ".nuxt",
  ".output",
  ".vite",
  "coverage",
  "dist",
  "node_modules",
]);

export const isFile = (filePath: string): boolean => {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
};

export const isDirectory = (directory: string): boolean => {
  try {
    return fs.statSync(directory).isDirectory();
  } catch {
    return false;
  }
};

export const readJsonFile = <T>(filePath: string): T | null => {
  if (!isFile(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
};

export const countSourceFiles = (rootDirectory: string): number => {
  let count = 0;
  const pending = [rootDirectory];

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current) continue;

    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!entry.name.startsWith(".") && !IGNORED_DIRECTORIES.has(entry.name)) {
          pending.push(path.join(current, entry.name));
        }
        continue;
      }

      if (entry.isFile() && SOURCE_FILE_PATTERN.test(entry.name)) {
        count++;
      }
    }
  }

  return count;
};

export const toRelativePath = (filePath: string, rootDirectory: string): string =>
  path.isAbsolute(filePath) ? path.relative(rootDirectory, filePath) || "." : filePath;

export const walkUp = (startDirectory: string, callback: (directory: string) => string | null): string | null => {
  let current = startDirectory;
  while (true) {
    const result = callback(current);
    if (result) return result;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
};

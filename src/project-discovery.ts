import fs from "node:fs";
import path from "node:path";
import type { Framework, ProjectInfo } from "./types.js";
import { countSourceFiles, isDirectory, isFile, readJsonFile } from "./utils/fs.js";

interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  workspaces?: string[] | { packages?: string[] };
}

export interface WorkspaceProject {
  name: string;
  directory: string;
}

const collectDependencies = (packageJson: PackageJson): Record<string, string> => ({
  ...packageJson.peerDependencies,
  ...packageJson.dependencies,
  ...packageJson.devDependencies,
});

const detectFramework = (dependencies: Record<string, string>): Framework => {
  if (dependencies.nuxt) return "nuxt";
  if (dependencies.vite || dependencies["@vitejs/plugin-vue"]) return "vite";
  if (dependencies["@vue/cli-service"]) return "vue-cli";
  return "unknown";
};

const parsePnpmWorkspacePatterns = (rootDirectory: string): string[] => {
  const workspacePath = path.join(rootDirectory, "pnpm-workspace.yaml");
  if (!isFile(workspacePath)) return [];
  const patterns: string[] = [];
  let inPackages = false;
  for (const line of fs.readFileSync(workspacePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "packages:") {
      inPackages = true;
      continue;
    }
    if (inPackages && trimmed.startsWith("-")) {
      patterns.push(trimmed.replace(/^-\s*/, "").replaceAll("\"", "").replaceAll("'", ""));
      continue;
    }
    if (inPackages && trimmed.length > 0 && !trimmed.startsWith("#")) {
      inPackages = false;
    }
  }
  return patterns;
};

const workspacePatterns = (rootDirectory: string, packageJson: PackageJson): string[] => {
  const pnpmPatterns = parsePnpmWorkspacePatterns(rootDirectory);
  if (pnpmPatterns.length > 0) return pnpmPatterns;
  if (Array.isArray(packageJson.workspaces)) return packageJson.workspaces;
  return packageJson.workspaces?.packages ?? [];
};

const resolvePatternDirectories = (rootDirectory: string, pattern: string): string[] => {
  const cleanPattern = pattern.replace(/\/\*\*$/, "/*");
  if (!cleanPattern.includes("*")) {
    const directory = path.join(rootDirectory, cleanPattern);
    return isFile(path.join(directory, "package.json")) ? [directory] : [];
  }

  const wildcardIndex = cleanPattern.indexOf("*");
  const baseDirectory = path.join(rootDirectory, cleanPattern.slice(0, wildcardIndex));
  const suffix = cleanPattern.slice(wildcardIndex + 1);
  if (!isDirectory(baseDirectory)) return [];

  return fs
    .readdirSync(baseDirectory)
    .map((entry) => path.join(baseDirectory, entry, suffix))
    .filter((directory) => isDirectory(directory) && isFile(path.join(directory, "package.json")));
};

const hasVueDependency = (packageJson: PackageJson): boolean => {
  const dependencies = collectDependencies(packageJson);
  return Boolean(dependencies.vue || dependencies.nuxt || dependencies["@vue/cli-service"]);
};

export const listWorkspaceProjects = (rootDirectory: string): WorkspaceProject[] => {
  const packageJson = readJsonFile<PackageJson>(path.join(rootDirectory, "package.json"));
  if (!packageJson) return [];

  const projects: WorkspaceProject[] = [];
  if (hasVueDependency(packageJson)) {
    projects.push({ name: packageJson.name ?? path.basename(rootDirectory), directory: rootDirectory });
  }

  for (const pattern of workspacePatterns(rootDirectory, packageJson)) {
    for (const directory of resolvePatternDirectories(rootDirectory, pattern)) {
      const workspacePackageJson = readJsonFile<PackageJson>(path.join(directory, "package.json"));
      if (!workspacePackageJson || !hasVueDependency(workspacePackageJson)) continue;
      projects.push({
        name: workspacePackageJson.name ?? path.basename(directory),
        directory,
      });
    }
  }

  return projects;
};

export const discoverProject = (directory: string): ProjectInfo => {
  const rootDirectory = path.resolve(directory);
  const packageJsonPath = path.join(rootDirectory, "package.json");
  const packageJson = readJsonFile<PackageJson>(packageJsonPath);
  if (!packageJson) {
    throw new Error(`No package.json found in ${rootDirectory}`);
  }

  const dependencies = collectDependencies(packageJson);
  const vueVersion = dependencies.vue ?? (dependencies.nuxt ? "via nuxt" : null);
  const framework = detectFramework(dependencies);

  return {
    rootDirectory,
    projectName: packageJson.name ?? path.basename(rootDirectory),
    vueVersion,
    tailwindVersion: dependencies.tailwindcss ?? null,
    framework,
    hasTypeScript: isFile(path.join(rootDirectory, "tsconfig.json")),
    hasNuxt: Boolean(dependencies.nuxt),
    hasPinia: Boolean(dependencies.pinia),
    hasVueRouter: Boolean(dependencies["vue-router"]),
    sourceFileCount: countSourceFiles(rootDirectory),
  };
};

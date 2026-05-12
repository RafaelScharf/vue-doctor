import path from "node:path";
import type { VueDoctorConfig } from "./types.js";
import { isDirectory, readJsonFile, walkUp } from "./utils/fs.js";

interface PackageJsonWithConfig {
  vueDoctor?: VueDoctorConfig;
}

export interface LoadedConfig {
  config: VueDoctorConfig;
  sourceDirectory: string;
}

export const loadConfigWithSource = (directory: string): LoadedConfig | null => {
  const resolved = path.resolve(directory);
  const serialized = walkUp(resolved, (candidate) => {
    const configPath = path.join(candidate, "vue-doctor.config.json");
    const config = readJsonFile<VueDoctorConfig>(configPath);
    if (config) return JSON.stringify({ config, sourceDirectory: candidate });

    const packageJson = readJsonFile<PackageJsonWithConfig>(path.join(candidate, "package.json"));
    if (packageJson?.vueDoctor) {
      return JSON.stringify({ config: packageJson.vueDoctor, sourceDirectory: candidate });
    }

    return null;
  });
  return serialized ? (JSON.parse(serialized) as LoadedConfig) : null;
};

export const resolveConfigRootDir = (loadedConfig: LoadedConfig | null, fallbackDirectory: string): string => {
  const rootDir = loadedConfig?.config.rootDir;
  if (!rootDir) return path.resolve(fallbackDirectory);
  const resolved = path.isAbsolute(rootDir)
    ? rootDir
    : path.resolve(loadedConfig.sourceDirectory, rootDir);
  return isDirectory(resolved) ? resolved : path.resolve(fallbackDirectory);
};

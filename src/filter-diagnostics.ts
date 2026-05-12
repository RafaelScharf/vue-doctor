import { minimatch } from "minimatch";
import type { Diagnostic, VueDoctorConfig } from "./types.js";

const matchesAny = (filePath: string, patterns: string[] | undefined): boolean =>
  (patterns ?? []).some((pattern) => minimatch(filePath, pattern, { dot: true }));

export const filterDiagnostics = (
  diagnostics: Diagnostic[],
  config: VueDoctorConfig | null,
): Diagnostic[] => {
  const ignoredRules = new Set(config?.ignore?.rules ?? []);
  return diagnostics.filter((diagnostic) => {
    const ruleKey = `${diagnostic.plugin}/${diagnostic.rule}`;
    if (ignoredRules.has(ruleKey) || ignoredRules.has(diagnostic.rule)) return false;
    if (matchesAny(diagnostic.filePath, config?.ignore?.files)) return false;
    for (const override of config?.ignore?.overrides ?? []) {
      if (!matchesAny(diagnostic.filePath, override.files)) continue;
      if (!override.rules || override.rules.includes(ruleKey) || override.rules.includes(diagnostic.rule)) {
        return false;
      }
    }
    return true;
  });
};

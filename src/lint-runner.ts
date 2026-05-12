import fs from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import pluginVue from "eslint-plugin-vue";
import tsParser from "@typescript-eslint/parser";
import vueParser from "vue-eslint-parser";
import vueDoctorPlugin from "./eslint-plugin.js";
import { RULE_CATEGORIES, RULE_HELP } from "./rules/metadata.js";
import type { Diagnostic, ProjectInfo, VueDoctorConfig } from "./types.js";
import { SOURCE_FILE_PATTERN } from "./utils/fs.js";

interface RunLintOptions {
  rootDirectory: string;
  project: ProjectInfo;
  includePaths?: string[];
  userConfig: VueDoctorConfig | null;
  respectInlineDisables: boolean;
}

const baseRuleEntries = (project: ProjectInfo): Record<string, "error" | "warn"> => {
  const entries = Object.keys(RULE_CATEGORIES).map((ruleName) => [`vue-doctor/${ruleName}`, "warn"] as const);
  const rules = Object.fromEntries(entries) as Record<string, "error" | "warn">;
  rules["vue-doctor/no-eval"] = "error";
  rules["vue-doctor/no-v-html-untrusted"] = "error";
  rules["vue-doctor/no-secrets-in-client-code"] = "error";
  rules["vue-doctor/no-untrusted-template"] = "error";

  if (!project.hasNuxt) {
    for (const ruleName of Object.keys(rules)) {
      if (ruleName.startsWith("vue-doctor/nuxt-")) delete rules[ruleName];
    }
  }

  return rules;
};

const DEFAULT_IGNORE_PATTERNS = [
  "**/node_modules/**",
  "**/dist/**",
  "**/coverage/**",
  "**/.nuxt/**",
  "**/.output/**",
  "**/.vite/**",
  "**/playwright-report/**",
  "**/test-results/**",
];

const normalizeIncludePaths = (rootDirectory: string, includePaths?: string[]): string[] => {
  if (includePaths !== undefined) {
    return includePaths
      .filter((filePath) => SOURCE_FILE_PATTERN.test(filePath))
      .map((filePath) => (path.isAbsolute(filePath) ? path.relative(rootDirectory, filePath) : filePath));
  }
  return ["**/*.{vue,js,jsx,ts,tsx,mjs,cjs}"];
};

const hasVueDoctorDisable = (rootDirectory: string, diagnostic: Diagnostic): boolean => {
  if (diagnostic.line <= 1) return false;
  const fullPath = path.resolve(rootDirectory, diagnostic.filePath);
  if (!fs.existsSync(fullPath)) return false;
  const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
  const ruleKey = `${diagnostic.plugin}/${diagnostic.rule}`;
  for (let lineIndex = diagnostic.line - 2; lineIndex >= 0; lineIndex--) {
    const line = lines[lineIndex] ?? "";
    if (!line.includes("vue-doctor-disable-next-line")) return false;
    if (line.includes(ruleKey) || line.includes(diagnostic.rule)) return true;
  }
  return false;
};

export const runLint = async (options: RunLintOptions): Promise<Diagnostic[]> => {
  const { rootDirectory, project, userConfig, respectInlineDisables } = options;
  const vueConfigs = project.vueVersion?.startsWith("2")
    ? pluginVue.configs["flat/vue2-recommended"]
    : pluginVue.configs["flat/recommended"];

  const eslint = new ESLint({
    cwd: rootDirectory,
    overrideConfigFile: true,
    ignore: true,
    overrideConfig: [
      {
        ignores: DEFAULT_IGNORE_PATTERNS,
      },
      ...(Array.isArray(vueConfigs) ? vueConfigs : []),
      {
        files: ["**/*.{vue,js,jsx,ts,tsx,mjs,cjs}"],
        languageOptions: {
          parser: vueParser,
          parserOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            parser: tsParser,
          },
        },
        plugins: {
          "vue-doctor": vueDoctorPlugin,
        },
        rules: userConfig?.customRulesOnly
          ? baseRuleEntries(project)
          : {
              ...baseRuleEntries(project),
            },
      },
    ],
  });

  const results = await eslint.lintFiles(normalizeIncludePaths(rootDirectory, options.includePaths));
  const diagnostics: Diagnostic[] = [];

  for (const result of results) {
    for (const message of result.messages) {
      const [plugin = "eslint", rule = message.ruleId ?? "unknown"] =
        message.ruleId?.split("/") ?? ["eslint", "unknown"];
      const diagnostic: Diagnostic = {
        filePath: path.relative(rootDirectory, result.filePath),
        plugin,
        rule,
        severity: message.severity === 2 ? "error" : "warning",
        message: message.message.replace(/\s+/g, " ").trim(),
        help: plugin === "vue-doctor" ? (RULE_HELP[rule] ?? "") : "",
        url: undefined,
        line: message.line ?? 0,
        column: message.column ?? 0,
        category: plugin === "vue-doctor" ? (RULE_CATEGORIES[rule] ?? "Other") : plugin === "vue" ? "Template & Correctness" : "Correctness",
      };
      if (respectInlineDisables && hasVueDoctorDisable(rootDirectory, diagnostic)) continue;
      diagnostics.push(diagnostic);
    }
  }

  return diagnostics;
};

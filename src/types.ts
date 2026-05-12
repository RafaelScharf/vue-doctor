export type FailOnLevel = "error" | "warning" | "none";

export type Framework = "nuxt" | "vite" | "vue-cli" | "unknown";

export interface ProjectInfo {
  rootDirectory: string;
  projectName: string;
  vueVersion: string | null;
  tailwindVersion: string | null;
  framework: Framework;
  hasTypeScript: boolean;
  hasNuxt: boolean;
  hasPinia: boolean;
  hasVueRouter: boolean;
  sourceFileCount: number;
}

export interface Diagnostic {
  filePath: string;
  plugin: string;
  rule: string;
  severity: "error" | "warning";
  message: string;
  help: string;
  url?: string;
  line: number;
  column: number;
  category: string;
  suppressionHint?: string;
}

export interface ScoreResult {
  score: number;
  label: "Great" | "Needs work" | "Critical";
}

export interface VueDoctorIgnoreOverride {
  files: string[];
  rules?: string[];
}

export interface VueDoctorConfig {
  ignore?: {
    rules?: string[];
    files?: string[];
    overrides?: VueDoctorIgnoreOverride[];
  };
  lint?: boolean;
  deadCode?: boolean;
  verbose?: boolean;
  diff?: boolean | string;
  failOn?: FailOnLevel;
  rootDir?: string;
  customRulesOnly?: boolean;
  respectInlineDisables?: boolean;
  adoptExistingLintConfig?: boolean;
}

export interface DiagnoseOptions {
  lint?: boolean;
  deadCode?: boolean;
  verbose?: boolean;
  includePaths?: string[];
  respectInlineDisables?: boolean;
}

export interface DiagnoseResult {
  diagnostics: Diagnostic[];
  score: ScoreResult;
  skippedChecks: string[];
  project: ProjectInfo;
  elapsedMilliseconds: number;
}

export interface ScanOptions extends DiagnoseOptions {
  scoreOnly?: boolean;
  silent?: boolean;
  configOverride?: VueDoctorConfig | null;
}

export interface DiffInfo {
  currentBranch: string;
  baseBranch: string;
  changedFiles: string[];
  isCurrentChanges: boolean;
}

export type JsonReportMode = "full" | "diff" | "staged";

export interface JsonReportProjectEntry {
  directory: string;
  project: ProjectInfo;
  diagnostics: Diagnostic[];
  score: ScoreResult;
  skippedChecks: string[];
  elapsedMilliseconds: number;
}

export interface JsonReportSummary {
  errorCount: number;
  warningCount: number;
  affectedFileCount: number;
  totalDiagnosticCount: number;
  score: number;
  scoreLabel: ScoreResult["label"];
}

export interface JsonReportError {
  message: string;
  name: string;
  chain: string[];
}

export interface JsonReport {
  schemaVersion: 1;
  version: string;
  ok: boolean;
  directory: string;
  mode: JsonReportMode;
  diff: {
    baseBranch: string;
    currentBranch: string;
    changedFileCount: number;
    isCurrentChanges: boolean;
  } | null;
  projects: JsonReportProjectEntry[];
  diagnostics: Diagnostic[];
  summary: JsonReportSummary;
  elapsedMilliseconds: number;
  error: JsonReportError | null;
}

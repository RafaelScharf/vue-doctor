# Spec: `vue-doctor` V1

## Summary

Build `vue-doctor`, a TypeScript CLI/API that diagnoses Vue projects for AI agents and humans. V1 focuses on project detection, Vue lint diagnostics, dead code detection, local scoring, JSON output, config, diff/staged modes, and a compact initial ruleset.

## Public Interfaces

- CLI: `vue-doctor [directory] [options]`.
- Flags: `--no-lint`, `--no-dead-code`, `--verbose`, `--score`, `--json`, `--json-compact`, `--yes`, `--full`, `--project <name>`, `--diff [base]`, `--staged`, `--offline`, `--fail-on <error|warning|none>`, `--annotations`, `--explain <file:line>`, `--why <file:line>`.
- Config: `vue-doctor.config.json` and `package.json#vueDoctor`.
- API: `diagnose()`, `toJsonReport()`, `summarizeDiagnostics()`, `buildJsonReport()`, `buildJsonReportError()`, and public report/types.

## Architecture

V1 uses ESLint with `vue-eslint-parser` and `eslint-plugin-vue` for Vue SFC analysis, plus Knip for dead code detection. Runners are isolated: project discovery detects framework context, lint runs Vue-aware rules, Knip reports unused files/exports/types, reporting formats output and JSON, and scoring is local.

## Initial Rule Surface

Categories cover reactivity/lifecycle, template correctness, performance, architecture, security, bundle size, and a small Nuxt rule set. Each custom rule has category/help metadata so diagnostics are useful to AI agents.

## Reliability

Runner failures are non-fatal and recorded as `skippedChecks`. JSON mode always writes valid JSON to stdout. Inline `eslint-disable*` and `vue-doctor-disable-next-line` suppressions are respected by default, with audit mode available through `--no-respect-inline-disables`.

## Acceptance

`npx vue-doctor . --json` must produce parseable JSON, `--score` must return a 0-100 integer, `--fail-on` must set the exit code from normalized diagnostics, and test fixtures must cover each initial rule category.

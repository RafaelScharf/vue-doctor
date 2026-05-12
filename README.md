# Vue Doctor

`vue-doctor` diagnoses Vue codebases for AI agents and humans. One command scans Vue SFCs and TypeScript/JavaScript files, finds correctness, reactivity, security, performance, architecture, bundle-size, Nuxt, and dead-code issues, then returns a local 0-100 health score with actionable diagnostics.

V1 targets Vue 3, Nuxt 3/4, Vite, Vue CLI, and TypeScript projects. Vue 2 is supported on a best-effort basis through `eslint-plugin-vue`.

## Install

Run this at your Vue project root:

```bash
npx -y vue-doctor@latest .
```

### See It In Action

<video src="./assets/vue-doctor-demo.mp4" controls muted playsinline></video>

[Watch the demo](./assets/vue-doctor-demo.mp4)

You will get a score, issue summary, and the highest-signal diagnostics by default. Use `--verbose` to print every finding.

Score labels:

- `75+`: Great
- `50-74`: Needs work
- `<50`: Critical

## GitHub Actions

This repository ships a composite action. Add `.github/workflows/vue-doctor.yml` to a Vue app:

```yaml
name: Vue Doctor

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  pull-requests: write

jobs:
  vue-doctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: RafaelScharf/vue-doctor@main
        with:
          diff: main
          github-token: ${{ secrets.GITHUB_TOKEN }}
          fail-on: warning
```

The action exposes a `score` output and posts or updates a PR comment when `github-token` is set on `pull_request` events.

Prefer a plain command in CI?

```yaml
- run: npx -y vue-doctor@latest . --fail-on warning --annotations
```

## Install For Coding Agents

Teach repo-local agents to run Vue Doctor before finishing Vue work:

```bash
npx -y vue-doctor@latest install
```

The installer creates or updates a managed section in `AGENTS.md`. It preserves existing project guidance and replaces only the section between `<!-- vue-doctor:start -->` and `<!-- vue-doctor:end -->`.

## CLI

```bash
vue-doctor [directory] [options]
```

Options:

```text
-v, --version                  display the version number
--lint                         enable linting
--no-lint                      skip linting
--dead-code                    enable dead code detection
--no-dead-code                 skip dead code detection
--verbose                      show every diagnostic
--score                        output only the numeric score
--json                         output a structured JSON report
--json-compact                 with --json, emit compact JSON
-y, --yes                      skip prompts
--full                         force a full scan
--project <name>               select workspace project
--diff [base]                  scan files changed vs a base branch
--staged                       scan staged files
--offline                      calculate score locally
--fail-on <level>              exit with error code on diagnostics: error, warning, none
--annotations                  output GitHub Actions annotations
--explain <file:line>          explain diagnostics at a specific location
--why <file:line>              alias for --explain
--respect-inline-disables      respect inline suppressions
--no-respect-inline-disables   audit mode: ignore inline suppressions
install [directory]            install Vue Doctor guidance for coding agents
```

`--json` always writes a parseable JSON document to stdout. Errors are reported as `{ "ok": false, ... }` with an empty diagnostic list.

`--score` prints only the integer score, which is useful for automation and release gates.

## Configuration

Create `vue-doctor.config.json` at your project root:

```json
{
  "failOn": "warning",
  "deadCode": true,
  "ignore": {
    "rules": ["vue-doctor/no-barrel-import"],
    "files": ["src/generated/**"],
    "overrides": [
      {
        "files": ["src/legacy/**"],
        "rules": ["vue-doctor/no-mixed-options-composition-in-component"]
      }
    ]
  }
}
```

You can also place the same object under `package.json#vueDoctor`. CLI flags override config values.

Config keys:

| Key | Type | Default |
| --- | --- | --- |
| `ignore.rules` | `string[]` | `[]` |
| `ignore.files` | `string[]` | `[]` |
| `ignore.overrides` | `{ files, rules? }[]` | `[]` |
| `lint` | `boolean` | `true` |
| `deadCode` | `boolean` | `true` |
| `verbose` | `boolean` | `false` |
| `diff` | `boolean \| string` | unset |
| `failOn` | `"error" \| "warning" \| "none"` | `"none"` |
| `rootDir` | `string` | scanned directory |
| `customRulesOnly` | `boolean` | `false` |
| `respectInlineDisables` | `boolean` | `true` |
| `adoptExistingLintConfig` | `boolean` | `true` |

## Inline Suppressions

ESLint `eslint-disable*` comments are respected by ESLint. Vue Doctor also supports focused suppressions:

```ts
// vue-doctor-disable-next-line vue-doctor/no-eval
eval(input);
```

When two rules fire on the same line, comma-separate them:

```ts
// vue-doctor-disable-next-line vue-doctor/no-eval, vue-doctor/no-secrets-in-client-code
eval(import.meta.env.PRIVATE_TOKEN);
```

Or stack one comment per rule directly above the target line:

```ts
// vue-doctor-disable-next-line vue-doctor/no-eval
// vue-doctor-disable-next-line vue-doctor/no-secrets-in-client-code
eval(import.meta.env.PRIVATE_TOKEN);
```

Only a contiguous block of `vue-doctor-disable-next-line` comments immediately above the diagnostic is honored.

## Diff And Staged Modes

`--diff [base]` scans only source files changed against a base branch. Use `--diff main`, `--diff develop`, or set `"diff": "main"` in config.

`--staged` scans only files in the git index. `--staged` and `--diff` cannot be combined.

Dead-code detection is skipped for diff and staged scans because Knip needs full-project context.

## Rule Surface

Vue Doctor combines `eslint-plugin-vue`, `vue-eslint-parser`, and a Vue-specific rule set:

- Reactivity & lifecycle: side effects in computed getters, derived state watchers, watcher chains, watcher cleanup, prop mutation, large deep reactivity literals.
- Template & correctness: unstable `v-for` keys, `v-if` with `v-for`, uncontrolled form value bindings.
- Performance: `v-memo`, `v-once`, layout-property animation, permanent `will-change`, giant components.
- Architecture: many boolean props, generic handler names, mixed Options/Composition API state.
- Security: `eval`, client secrets, `v-html`, dynamic templates.
- Bundle size: full lodash imports, Moment, heavy static imports, local barrel imports.
- Nuxt: private runtime config reads, client-only mounted fetches, missing page metadata, raw script tags.
- Dead code: unused files, exports, types, and duplicate exports through Knip.

## Node.js API

```ts
import { diagnose, toJsonReport, summarizeDiagnostics } from "vue-doctor/api";

const result = await diagnose(".");
console.log(result.score);
console.log(result.diagnostics);

const report = toJsonReport(result, { version: "0.1.0" });
console.log(summarizeDiagnostics(report.diagnostics));
```

`vue-doctor/api` re-exports the public report and diagnostic types, plus `buildJsonReport()` and `buildJsonReportError()` for integrations.

## ESLint Plugin

The same custom rules ship as an ESLint plugin:

```js
import vueDoctor from "vue-doctor/eslint-plugin";

export default [
  {
    plugins: {
      "vue-doctor": vueDoctor,
    },
    rules: {
      "vue-doctor/no-eval": "error",
      "vue-doctor/stable-v-for-key": "warn",
    },
  },
];
```

## Contributing

```bash
npm install
npm test
npm run typecheck
npm run build
node bin/vue-doctor.js fixtures/vue-vite --json
```

## License

Vue Doctor is MIT-licensed open-source software.

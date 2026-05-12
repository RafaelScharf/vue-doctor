# Vue Doctor README Demo Storyboard

Target duration: 72 seconds. Format: silent MP4, dark terminal-first visuals, short captions, monospaced text.

| Time | Scene | Visual |
| --- | --- | --- |
| 0-5s | Hook | Vue Doctor title and caption: "Your agent writes risky Vue/Nuxt. This catches it." |
| 5-12s | Demo fixture | Terminal enters `fixtures/vue-vite`; code callouts show `v-for` using `index`, `v-if` with `v-for`, and `v-html`. |
| 12-23s | Main command | Terminal types `npx -y vue-doctor@latest . --verbose`; report appears with `52/100 Needs work` and `14 issues (4 errors, 10 warnings)`. |
| 23-36s | Diagnostics | Findings grouped by category: Template & Correctness, Security, Reactivity & Lifecycle, Bundle Size, Performance. |
| 36-44s | Actionable help | Help text shows concrete fixes: stable domain keys, move filtering to computed, avoid `v-html`, keep computed pure, use computed instead of copied watcher state, avoid full lodash. |
| 44-51s | Agent automation | `--score` prints `52`; `--json --json-compact` shows parseable summary fields for agents and CI. |
| 51-58s | Install for agents | `npx -y vue-doctor@latest install` creates `AGENTS.md` guidance that tells coding agents to run Vue Doctor before finishing Vue/Nuxt work. |
| 58-64s | GitHub Actions | Workflow snippet and PR comment preview show score output and pull request feedback support. |
| 64-72s | Close | Final caption: "Score. Diagnostics. Agent-ready fixes." |

Intentional issues shown from `fixtures/vue-vite/src/App.vue`:

- Unstable `v-for` key: `:key="index"`.
- `v-if` used on the same element as `v-for`.
- `v-html` usage.
- `eval(...)`.
- Side effect in `computed`.
- Watcher copying derived state into a ref.
- Full lodash import.

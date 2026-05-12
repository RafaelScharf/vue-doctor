# README Demo Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a 45-75 second README-ready `assets/vue-doctor-demo.mp4` that shows Vue Doctor finding real issues in the demo Vue fixture.

**Architecture:** Use the existing `fixtures/vue-vite` project as the bad-code demo fixture, because it already contains the target Vue issues and produces real Vue Doctor diagnostics. Render a terminal-first silent MP4 from SVG storyboard frames, then embed the local MP4 in `README.md` immediately after the install command.

**Tech Stack:** Node.js for frame generation, macOS Quick Look for SVG rasterization, FFmpeg/libx264 for MP4 encoding, existing npm scripts for verification.

---

### Task 1: Storyboard

**Files:**
- Create: `assets/vue-doctor-demo-storyboard.md`

- [ ] **Step 1: Write the timeline**

Create a 68-second storyboard with scenes for the install command, bad Vue fixture, verbose scan, score, diagnostics, `--score`, `--json`, agent install, and GitHub Actions/PR comment.

- [ ] **Step 2: Check explicit coverage**

Confirm the storyboard names each required intentional problem: unstable `v-for` key, `v-if` with `v-for`, `v-html`, `eval`, computed side effect, derived-state watcher, and full lodash import.

### Task 2: Renderer

**Files:**
- Create: `scripts/render-demo-video.mjs`
- Create: `assets/vue-doctor-demo.mp4`

- [ ] **Step 1: Create SVG scenes**

Implement a Node script that writes dark, terminal-style SVG scenes to a temp directory. Use real scan facts from `fixtures/vue-vite`: `52/100 Needs work`, `14 issues`, `4 errors`, and `10 warnings`.

- [ ] **Step 2: Rasterize and encode**

Run:

```bash
node scripts/render-demo-video.mjs
```

Expected: `assets/vue-doctor-demo.mp4` exists and FFmpeg reports a duration between 45 and 75 seconds.

### Task 3: README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Embed the video**

Add the local video reference immediately after the install command:

```markdown
https://github.com/user-attachments/assets/...
```

For this repository, use:

```html
<video src="./assets/vue-doctor-demo.mp4" controls muted playsinline></video>
```

- [ ] **Step 2: Keep install text intact**

Do not move the GitHub Actions, agent install, configuration, suppressions, or CLI sections.

### Task 4: Verification

**Files:**
- Verify: `assets/vue-doctor-demo.mp4`
- Verify: `README.md`
- Run: package scripts

- [ ] **Step 1: Verify artifact presence and duration**

Run:

```bash
test -f assets/vue-doctor-demo.mp4
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 assets/vue-doctor-demo.mp4
```

Expected: file exists and duration is `45 <= duration <= 75`.

- [ ] **Step 2: Verify README reference**

Run:

```bash
rg "assets/vue-doctor-demo.mp4" README.md
```

Expected: one README reference.

- [ ] **Step 3: Run required gates**

Run:

```bash
npm test
npm run typecheck
npm run build
```

Expected: all pass.

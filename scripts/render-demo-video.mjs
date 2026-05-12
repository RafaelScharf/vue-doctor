#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const root = resolve(import.meta.dirname, "..");
const assetsDir = join(root, "assets");
const workDir = join(tmpdir(), "vue-doctor-demo-render");
const frameDir = join(workDir, "frames");
const output = join(assetsDir, "vue-doctor-demo.mp4");
const font = "Menlo, SFMono-Regular, Monaco, Consolas, monospace";

const scenes = [
  {
    duration: 5,
    caption: "Vue Doctor",
    eyebrow: "README demo",
    lines: [
      { text: "Your agent writes risky Vue/Nuxt.", color: "#e6edf3", size: 54, weight: 700 },
      { text: "This catches it before review.", color: "#7dd3fc", size: 54, weight: 700 },
      { text: "One command. Local score. Actionable diagnostics.", color: "#9ca3af", size: 31 },
    ],
    chips: ["Vue 3", "Nuxt", "Vite", "AI agents", "CI"],
  },
  {
    duration: 7,
    caption: "Open a small Vue fixture with intentional problems",
    terminal: [
      { text: "$ cd fixtures/vue-vite", color: "#e6edf3" },
      { text: "$ sed -n '1,34p' src/App.vue", color: "#e6edf3" },
      { text: "3  <article v-for=\"(item, index) in items\" :key=\"index\" v-if=\"item.visible\">", color: "#fbbf24" },
      { text: "4    <span v-html=\"item.html\" />", color: "#fb7185" },
      { text: "11 import _ from \"lodash\";", color: "#c084fc" },
      { text: "17 const bad = computed(() => {", color: "#60a5fa" },
      { text: "18   label.value = props.title", color: "#fb7185" },
      { text: "22 watch(() => props.title, title => { label.value = title })", color: "#60a5fa" },
      { text: "29 eval(String(bad.value))", color: "#fb7185" },
    ],
    callouts: ["unstable key", "v-if + v-for", "v-html", "eval", "computed side effect", "derived-state watcher", "full lodash"],
  },
  {
    duration: 11,
    caption: "Run the same command developers paste into a repo",
    terminal: [
      { text: "$ npx -y vue-doctor@latest . --verbose", color: "#e6edf3" },
      { text: "", color: "#e6edf3" },
      { text: "Vue Doctor (fixture-vue-vite)", color: "#7dd3fc" },
      { text: "52/100 Needs work", color: "#fbbf24", size: 42, weight: 700 },
      { text: "14 issues (4 errors, 10 warnings) across 1/1 files", color: "#e6edf3" },
      { text: "", color: "#e6edf3" },
      { text: "x Template & Correctness vue/no-use-v-if-with-v-for", color: "#fb7185" },
      { text: "  src/App.vue:3", color: "#9ca3af" },
      { text: "x Security vue-doctor/no-v-html-untrusted", color: "#fb7185" },
      { text: "  src/App.vue:4", color: "#9ca3af" },
      { text: "x Security vue-doctor/no-eval", color: "#fb7185" },
      { text: "  src/App.vue:29", color: "#9ca3af" },
    ],
    score: true,
  },
  {
    duration: 13,
    caption: "Findings are grouped by category, file, line, and rule",
    terminal: [
      { text: "! Template & Correctness vue-doctor/stable-v-for-key", color: "#fbbf24" },
      { text: "  v-for is missing a stable key.", color: "#e6edf3" },
      { text: "  src/App.vue:3", color: "#9ca3af" },
      { text: "", color: "#e6edf3" },
      { text: "! Reactivity & Lifecycle vue-doctor/no-side-effect-in-computed", color: "#fbbf24" },
      { text: "  Computed getter contains side effects.", color: "#e6edf3" },
      { text: "  src/App.vue:17", color: "#9ca3af" },
      { text: "", color: "#e6edf3" },
      { text: "! Bundle Size vue-doctor/no-full-lodash-import", color: "#fbbf24" },
      { text: "  Avoid importing the full lodash package.", color: "#e6edf3" },
      { text: "  src/App.vue:11", color: "#9ca3af" },
      { text: "", color: "#e6edf3" },
      { text: "! Performance vue-doctor/prefer-v-memo-for-large-list", color: "#fbbf24" },
      { text: "  Complex v-for row has no v-memo.", color: "#e6edf3" },
    ],
    sidebar: [
      ["Security", "v-html, eval"],
      ["Reactivity", "computed, watch"],
      ["Template", "v-for, v-if"],
      ["Bundle Size", "lodash"],
    ],
  },
  {
    duration: 8,
    caption: "The report gives fixes an agent can act on",
    terminal: [
      { text: "Help", color: "#7dd3fc", size: 38, weight: 700 },
      { text: "Use a stable domain key for v-for.", color: "#e6edf3" },
      { text: "Move filtering into a computed value.", color: "#e6edf3" },
      { text: "Avoid v-html unless trusted and sanitized.", color: "#e6edf3" },
      { text: "Computed getters should be pure.", color: "#e6edf3" },
      { text: "Use computed() instead of copying watcher state.", color: "#e6edf3" },
      { text: "Import specific lodash functions or native APIs.", color: "#e6edf3" },
    ],
    callouts: ["actionable", "local", "line-level"],
  },
  {
    duration: 7,
    caption: "Automation output for agents and CI",
    terminal: [
      { text: "$ npx -y vue-doctor@latest . --score", color: "#e6edf3" },
      { text: "52", color: "#7dd3fc", size: 42, weight: 700 },
      { text: "", color: "#e6edf3" },
      { text: "$ npx -y vue-doctor@latest . --json --json-compact", color: "#e6edf3" },
      { text: "{\"ok\":true,\"summary\":{\"errorCount\":4,\"warningCount\":10,", color: "#a7f3d0" },
      { text: " \"totalDiagnosticCount\":14,\"score\":52,\"scoreLabel\":\"Needs work\"}}", color: "#a7f3d0" },
    ],
    chips: ["--score", "--json", "--json-compact"],
  },
  {
    duration: 7,
    caption: "Install repo-local guidance for coding agents",
    terminal: [
      { text: "$ npx -y vue-doctor@latest install", color: "#e6edf3" },
      { text: "Created AGENTS.md", color: "#7dd3fc", size: 40, weight: 700 },
      { text: "", color: "#e6edf3" },
      { text: "## Vue Doctor", color: "#e6edf3" },
      { text: "After changing Vue, Nuxt, Vite, or TypeScript code,", color: "#e6edf3" },
      { text: "run Vue Doctor before finishing:", color: "#e6edf3" },
      { text: "npx -y vue-doctor@latest . --verbose --diff", color: "#a7f3d0" },
    ],
    callouts: ["Codex", "Claude Code", "Cursor", "OpenCode"],
  },
  {
    duration: 6,
    caption: "GitHub Actions can gate PRs and post findings",
    terminal: [
      { text: "uses: RafaelScharf/vue-doctor@main", color: "#e6edf3" },
      { text: "with:", color: "#e6edf3" },
      { text: "  diff: main", color: "#a7f3d0" },
      { text: "  github-token: ${{ secrets.GITHUB_TOKEN }}", color: "#a7f3d0" },
      { text: "  fail-on: warning", color: "#a7f3d0" },
      { text: "", color: "#e6edf3" },
      { text: "PR comment: Vue Doctor 52/100 - 14 findings", color: "#7dd3fc", size: 36, weight: 700 },
    ],
    chips: ["score output", "PR comment", "annotations"],
  },
  {
    duration: 4,
    caption: "Score. Diagnostics. Agent-ready fixes.",
    lines: [
      { text: "Vue Doctor", color: "#e6edf3", size: 72, weight: 800 },
      { text: "Catch risky Vue before it lands.", color: "#7dd3fc", size: 48, weight: 700 },
      { text: "npx -y vue-doctor@latest .", color: "#a7f3d0", size: 38 },
    ],
    chips: ["0-100 score", "Vue/Nuxt rules", "CI", "agents"],
  },
];

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const text = (content, x, y, options = {}) => {
  const size = options.size ?? 31;
  const color = options.color ?? "#e6edf3";
  const weight = options.weight ?? 500;
  const family = options.family ?? font;
  return `<text x="${x}" y="${y}" fill="${color}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="0">${esc(content)}</text>`;
};

const rect = (x, y, width, height, fill, options = {}) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${options.rx ?? 0}" fill="${fill}"${
    options.stroke ? ` stroke="${options.stroke}" stroke-width="${options.strokeWidth ?? 1}"` : ""
  }/>`;

const chip = (label, x, y, fill = "#132238", color = "#c9d1d9") =>
  `${rect(x, y, label.length * 18 + 36, 46, fill, { rx: 8, stroke: "#26384f" })}${text(label, x + 18, y + 31, {
    size: 23,
    color,
    weight: 650,
  })}`;

const terminal = (lines, options = {}) => {
  const x = options.x ?? 110;
  const y = options.y ?? 232;
  const width = options.width ?? 1240;
  const height = options.height ?? 685;
  const lineHeight = options.lineHeight ?? 46;
  let out = "";
  out += rect(x, y, width, height, "#0d1117", { rx: 12, stroke: "#2d3b4f", strokeWidth: 2 });
  out += rect(x, y, width, 58, "#111827", { rx: 12 });
  out += `<circle cx="${x + 32}" cy="${y + 30}" r="9" fill="#ff5f57"/>`;
  out += `<circle cx="${x + 61}" cy="${y + 30}" r="9" fill="#ffbd2e"/>`;
  out += `<circle cx="${x + 90}" cy="${y + 30}" r="9" fill="#28c840"/>`;
  out += text("vue-doctor demo", x + 124, y + 38, { size: 22, color: "#9ca3af", weight: 600 });
  let currentY = y + 105;
  for (const line of lines) {
    out += text(line.text, x + 40, currentY, {
      size: line.size ?? 29,
      color: line.color,
      weight: line.weight ?? 500,
    });
    currentY += line.size && line.size > 34 ? lineHeight + 12 : lineHeight;
  }
  return out;
};

const renderScene = (scene, index) => {
  let body = "";
  body += rect(0, 0, 1920, 1920, "#070b14");
  body += rect(0, 0, 1920, 1080, "#080d18");
  body += `<path d="M0 860 C390 785 640 1010 1030 900 C1320 820 1515 690 1920 760 L1920 1080 L0 1080 Z" fill="#0c1827"/>`;
  body += rect(70, 72, 1780, 936, "#0b1020", { rx: 18, stroke: "#1f2a44", strokeWidth: 2 });
  body += text(scene.eyebrow ?? "Vue Doctor", 110, 132, { size: 25, color: "#7dd3fc", weight: 800 });
  body += text(scene.caption, 110, 184, { size: 36, color: "#e6edf3", weight: 750 });

  if (scene.terminal) body += terminal(scene.terminal);

  if (scene.lines) {
    let y = 380;
    for (const line of scene.lines) {
      body += text(line.text, 160, y, line);
      y += (line.size ?? 44) + 42;
    }
  }

  if (scene.score) {
    body += rect(1430, 260, 300, 300, "#111827", { rx: 16, stroke: "#334155", strokeWidth: 2 });
    body += text("52", 1514, 390, { size: 104, color: "#fbbf24", weight: 800 });
    body += text("/100", 1542, 448, { size: 38, color: "#e6edf3", weight: 700 });
    body += text("Needs work", 1492, 510, { size: 34, color: "#fbbf24", weight: 700 });
  }

  if (scene.callouts) {
    let x = 1385;
    let y = 270;
    for (const callout of scene.callouts) {
      body += chip(callout, x, y, "#111827", "#e6edf3");
      y += 64;
    }
  }

  if (scene.sidebar) {
    let y = 292;
    body += rect(1408, 232, 330, 520, "#111827", { rx: 14, stroke: "#334155", strokeWidth: 2 });
    for (const [label, detail] of scene.sidebar) {
      body += text(label, 1444, y, { size: 29, color: "#7dd3fc", weight: 800 });
      body += text(detail, 1444, y + 38, { size: 24, color: "#c9d1d9" });
      y += 116;
    }
  }

  if (scene.chips) {
    let x = 160;
    for (const item of scene.chips) {
      body += chip(item, x, 850, "#12233a", "#bfdbfe");
      x += item.length * 18 + 56;
    }
  }

  body += text(`0:${String(Math.round(scenes.slice(0, index + 1).reduce((sum, item) => sum + item.duration, 0))).padStart(2, "0")}`, 1748, 960, {
    size: 24,
    color: "#64748b",
    weight: 600,
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1920" viewBox="0 0 1920 1920">${body}</svg>`;
};

rmSync(workDir, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });
mkdirSync(assetsDir, { recursive: true });

const concatLines = [];

scenes.forEach((scene, index) => {
  const basename = `scene-${String(index + 1).padStart(2, "0")}`;
  const svgPath = join(frameDir, `${basename}.svg`);
  writeFileSync(svgPath, renderScene(scene, index), "utf8");
  execFileSync("qlmanage", ["-t", "-s", "1920", "-o", frameDir, svgPath], { stdio: "ignore" });
  const pngPath = `${svgPath}.png`;
  concatLines.push(`file '${pngPath.replaceAll("'", "'\\''")}'`);
  concatLines.push(`duration ${scene.duration}`);
});

const lastPng = join(frameDir, `scene-${String(scenes.length).padStart(2, "0")}.svg.png`);
concatLines.push(`file '${lastPng.replaceAll("'", "'\\''")}'`);

const concatPath = join(workDir, "concat.txt");
writeFileSync(concatPath, `${concatLines.join("\n")}\n`, "utf8");

execFileSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatPath,
    "-vf",
    "crop=1920:1080:0:0,fps=30,format=yuv420p",
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    output,
  ],
  { stdio: "inherit" },
);

console.log(`Wrote ${output}`);

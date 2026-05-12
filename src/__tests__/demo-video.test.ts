import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");

describe("README demo video pipeline", () => {
  it("renders through Remotion using captured Vue Doctor CLI output", () => {
    const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const renderScript = fs.readFileSync(path.join(root, "scripts/render-demo-video.mjs"), "utf8");

    expect(packageJson.scripts?.["render:demo"] ?? "").toContain("scripts/render-demo-video.mjs");
    expect(packageJson.devDependencies).toHaveProperty("@remotion/cli");
    expect(packageJson.devDependencies).toHaveProperty("remotion");
    expect(renderScript).toContain("node bin/vue-doctor.js fixtures/vue-vite --verbose");
    expect(renderScript).toContain("node bin/vue-doctor.js fixtures/vue-vite --json --json-compact");
    expect(renderScript).toContain("remotion");
    expect(fs.existsSync(path.join(root, "remotion/Root.tsx"))).toBe(true);
  });
});

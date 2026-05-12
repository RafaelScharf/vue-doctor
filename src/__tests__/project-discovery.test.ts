import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { discoverProject } from "../project-discovery.js";

const makeProject = (packageJson: object): string => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vue-doctor-project-"));
  fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify(packageJson, null, 2));
  fs.writeFileSync(path.join(directory, "tsconfig.json"), "{}");
  fs.mkdirSync(path.join(directory, "src"));
  fs.writeFileSync(path.join(directory, "src", "App.vue"), "<template><div /></template>");
  return directory;
};

describe("discoverProject", () => {
  it("detects a Vue Vite TypeScript project", () => {
    const directory = makeProject({
      name: "example",
      dependencies: {
        vue: "^3.5.0",
        vite: "^7.0.0",
        pinia: "^3.0.0",
        "vue-router": "^4.0.0",
      },
    });

    expect(discoverProject(directory)).toMatchObject({
      projectName: "example",
      vueVersion: "^3.5.0",
      framework: "vite",
      hasTypeScript: true,
      hasPinia: true,
      hasVueRouter: true,
      sourceFileCount: 1,
    });
  });

  it("detects Nuxt projects without a direct vue dependency", () => {
    const directory = makeProject({
      name: "nuxt-app",
      dependencies: {
        nuxt: "^4.0.0",
      },
    });

    expect(discoverProject(directory)).toMatchObject({
      framework: "nuxt",
      hasNuxt: true,
      vueVersion: "via nuxt",
    });
  });
});

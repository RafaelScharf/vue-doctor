import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const makeProject = (packageJson: object, source: string): string => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vue-doctor-cli-"));
  fs.mkdirSync(path.join(directory, "src"));
  fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify(packageJson, null, 2));
  fs.writeFileSync(path.join(directory, "src", "main.ts"), source);
  return directory;
};

const runCli = (directory: string, args: string[] = []) =>
  spawnSync(process.execPath, ["--import", "tsx", "src/cli.ts", directory, ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
  });

describe("vue-doctor CLI", () => {
  it("uses package.json vueDoctor.failOn when no --fail-on flag is passed", () => {
    const directory = makeProject(
      {
        name: "configured-app",
        dependencies: {
          vue: "^3.5.0",
          vite: "^7.0.0",
        },
        vueDoctor: {
          deadCode: false,
          failOn: "error",
        },
      },
      "eval(input)",
    );

    const result = runCli(directory, ["--json"]);

    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({
      ok: true,
      summary: {
        errorCount: 1,
      },
    });
  });
});

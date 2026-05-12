import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { diagnose } from "../scan.js";

const makeProject = (source: string): string => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vue-doctor-scan-"));
  fs.mkdirSync(path.join(directory, "src"));
  fs.writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify(
      {
        name: "scan-app",
        dependencies: {
          vue: "^3.5.0",
          vite: "^7.0.0",
        },
        vueDoctor: {
          deadCode: false,
        },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(path.join(directory, "src", "main.ts"), source);
  return directory;
};

describe("diagnose configuration and suppressions", () => {
  it("honors stacked vue-doctor-disable-next-line comments", async () => {
    const directory = makeProject(`
// vue-doctor-disable-next-line vue-doctor/no-eval
// vue-doctor-disable-next-line vue-doctor/no-full-lodash-import
eval(input)
`);

    const result = await diagnose(directory);

    expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).not.toContain("no-eval");
  });
});

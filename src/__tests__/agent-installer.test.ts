import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { installAgentInstructions } from "../agent-installer.js";

describe("installAgentInstructions", () => {
  it("creates AGENTS.md with Vue Doctor instructions", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vue-doctor-agent-"));

    const result = installAgentInstructions(directory);
    const content = fs.readFileSync(path.join(directory, "AGENTS.md"), "utf8");

    expect(result.created).toBe(true);
    expect(content).toContain("<!-- vue-doctor:start -->");
    expect(content).toContain("npx -y vue-doctor@latest . --verbose --diff");
  });

  it("updates the managed section without removing existing guidance", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "vue-doctor-agent-"));
    const agentsPath = path.join(directory, "AGENTS.md");
    fs.writeFileSync(
      agentsPath,
      "# Project Rules\n\nKeep this line.\n\n<!-- vue-doctor:start -->\nOld content\n<!-- vue-doctor:end -->\n",
    );

    const result = installAgentInstructions(directory);
    const content = fs.readFileSync(agentsPath, "utf8");

    expect(result.created).toBe(false);
    expect(content).toContain("Keep this line.");
    expect(content).not.toContain("Old content");
    expect(content).toContain("vue-doctor-disable-next-line");
  });
});

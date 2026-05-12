import fs from "node:fs";
import path from "node:path";

const START_MARKER = "<!-- vue-doctor:start -->";
const END_MARKER = "<!-- vue-doctor:end -->";

const agentSection = `${START_MARKER}
## Vue Doctor

After changing Vue, Nuxt, Vite, or TypeScript application code, run Vue Doctor before finishing:

\`\`\`bash
npx -y vue-doctor@latest . --verbose --diff
\`\`\`

For broad cleanup or release readiness, run a full scan:

\`\`\`bash
npx -y vue-doctor@latest . --verbose
\`\`\`

Fix errors first, then warnings. If a diagnostic is intentionally accepted, add the narrowest possible ignore in \`vue-doctor.config.json\` or use a focused inline suppression:

\`\`\`ts
// vue-doctor-disable-next-line vue-doctor/no-eval
eval(input);
\`\`\`
${END_MARKER}`;

export interface AgentInstallResult {
  path: string;
  created: boolean;
}

const replaceManagedSection = (content: string): string => {
  const start = content.indexOf(START_MARKER);
  const end = content.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start) {
    return `${content.trimEnd()}\n\n${agentSection}\n`;
  }
  return `${content.slice(0, start).trimEnd()}\n\n${agentSection}\n${content.slice(end + END_MARKER.length).trimStart()}`;
};

export const installAgentInstructions = (directory: string): AgentInstallResult => {
  const rootDirectory = path.resolve(directory);
  fs.mkdirSync(rootDirectory, { recursive: true });
  const agentsPath = path.join(rootDirectory, "AGENTS.md");
  const created = !fs.existsSync(agentsPath);
  const existing = created ? "# Agent Instructions\n" : fs.readFileSync(agentsPath, "utf8");
  fs.writeFileSync(agentsPath, replaceManagedSection(existing));

  return {
    path: agentsPath,
    created,
  };
};

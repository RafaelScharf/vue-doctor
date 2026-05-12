import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type Diagnostic = {
  filePath: string;
  plugin: string;
  rule: string;
  severity: "error" | "warning";
  message: string;
  help: string;
  line: number;
  column: number;
  category: string;
};

type SourceLine = {
  number: number;
  text: string;
};

type DemoData = {
  generatedAt: string;
  commands: {
    verbose: string;
    score: string;
    json: string;
  };
  sourceLines: readonly SourceLine[];
  verboseOutput: readonly string[];
  scoreOutput: string;
  jsonOutput: string;
  summary: {
    errorCount: number;
    warningCount: number;
    affectedFileCount: number;
    totalDiagnosticCount: number;
    score: number;
    scoreLabel: string;
  };
  diagnostics: readonly Diagnostic[];
  project: unknown;
};

type SceneProps = {
  data: DemoData;
};

const colors = {
  page: "#f6f2e8",
  ink: "#172033",
  muted: "#6b7280",
  panel: "#fffaf0",
  terminal: "#0c111d",
  terminalChrome: "#151b2b",
  line: "#d8d0c2",
  green: "#24b47e",
  greenDark: "#0f7a55",
  blue: "#2374ab",
  yellow: "#e7a418",
  red: "#d94f45",
  violet: "#7c5cff",
};

const fontStack = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
const monoStack = '"SFMono-Regular", Menlo, Consolas, monospace';

const fit = (value: number, input: [number, number], output: [number, number]) =>
  interpolate(value, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

const appear = (frame: number, delay = 0, duration = 18) => ({
  opacity: fit(frame - delay, [0, duration], [0, 1]),
  transform: `translateY(${fit(frame - delay, [0, duration], [28, 0])}px)`,
});

const truncate = (value: string, maxLength: number) => (value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value);

const severityColor = (severity: Diagnostic["severity"]) => (severity === "error" ? colors.red : colors.yellow);

const Shell = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <div
    style={{
      background: colors.terminal,
      border: "2px solid #283349",
      borderRadius: 14,
      boxShadow: "0 28px 70px rgba(23, 32, 51, 0.18)",
      color: "#e9eef7",
      fontFamily: monoStack,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        alignItems: "center",
        background: colors.terminalChrome,
        borderBottom: "1px solid #263146",
        display: "flex",
        gap: 14,
        height: 58,
        padding: "0 24px",
      }}
    >
      <span style={{ background: "#ff5f57", borderRadius: "50%", height: 14, width: 14 }} />
      <span style={{ background: "#ffbd2e", borderRadius: "50%", height: 14, width: 14 }} />
      <span style={{ background: "#28c840", borderRadius: "50%", height: 14, width: 14 }} />
      <span style={{ color: "#97a3b6", fontSize: 21, fontWeight: 700, marginLeft: 12 }}>{label}</span>
    </div>
    {children}
  </div>
);

const Chrome = ({ children, eyebrow, title }: { children: React.ReactNode; eyebrow: string; title: string }) => (
  <AbsoluteFill
    style={{
      background: colors.page,
      color: colors.ink,
      fontFamily: fontStack,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        background:
          "linear-gradient(125deg, rgba(36,180,126,0.22), rgba(35,116,171,0.12) 34%, rgba(217,79,69,0.13) 66%, rgba(246,242,232,0) 82%)",
        height: 520,
        position: "absolute",
        right: -160,
        top: -120,
        transform: "rotate(-7deg)",
        width: 1120,
      }}
    />
    <div
      style={{
        borderBottom: `2px solid ${colors.line}`,
        display: "flex",
        justifyContent: "space-between",
        margin: "54px 72px 0",
        paddingBottom: 24,
        position: "relative",
        zIndex: 1,
      }}
    >
      <div>
        <div style={{ color: colors.greenDark, fontSize: 25, fontWeight: 850, letterSpacing: 0, textTransform: "uppercase" }}>
          {eyebrow}
        </div>
        <h1 style={{ fontSize: 58, lineHeight: 1.02, margin: "10px 0 0", maxWidth: 1180 }}>{title}</h1>
      </div>
      <div
        style={{
          alignSelf: "end",
          border: `2px solid ${colors.ink}`,
          borderRadius: 6,
          fontSize: 27,
          fontWeight: 850,
          padding: "12px 18px",
        }}
      >
        vue-doctor
      </div>
    </div>
    <div style={{ height: "100%", position: "relative", zIndex: 1 }}>{children}</div>
  </AbsoluteFill>
);

const Cursor = () => {
  const frame = useCurrentFrame();
  return (
    <span
      style={{
        background: "#a7f3d0",
        display: "inline-block",
        height: 30,
        marginLeft: 6,
        opacity: Math.floor(frame / 12) % 2 === 0 ? 1 : 0,
        transform: "translateY(5px)",
        width: 14,
      }}
    />
  );
};

const TypedCommand = ({ command, delay, fontSize = 29 }: { command: string; delay: number; fontSize?: number }) => {
  const frame = useCurrentFrame();
  const visible = Math.floor(fit(frame - delay, [0, 48], [0, command.length]));
  return (
    <div style={{ color: "#e9eef7", fontSize, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "pre" }}>
      <span style={{ color: "#7dd3fc" }}>$ </span>
      {command.replace(/^node /, "node ").slice(0, visible)}
      {visible < command.length ? <Cursor /> : null}
    </div>
  );
};

const SourcePanel = ({ lines }: { lines: readonly SourceLine[] }) => {
  const frame = useCurrentFrame();
  const interesting = new Set([3, 4, 11, 17, 18, 22, 29]);
  return (
    <Shell label="fixtures/vue-vite/src/App.vue">
      <div style={{ fontSize: 24, lineHeight: "38px", overflow: "hidden", padding: "32px 30px 34px" }}>
        {lines.slice(0, 30).map((line, index) => {
          const isHot = interesting.has(line.number);
          return (
            <div
              key={line.number}
              style={{
                ...appear(frame, 8 + index * 2, 10),
                background: isHot ? "rgba(217, 79, 69, 0.13)" : "transparent",
                borderLeft: isHot ? `5px solid ${line.number === 11 ? colors.violet : colors.red}` : "5px solid transparent",
                color: isHot ? "#fff3e8" : "#cbd5e1",
                display: "flex",
                paddingLeft: 12,
              }}
            >
              <span style={{ color: "#748094", marginRight: 24, textAlign: "right", width: 34 }}>{line.number}</span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "pre" }}>{line.text || " "}</span>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

const FindingCard = ({ diagnostic, index }: { diagnostic: Diagnostic; index: number }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        ...appear(frame, 18 + index * 5, 14),
        background: "#fffdf7",
        border: `2px solid ${colors.line}`,
        borderLeft: `9px solid ${severityColor(diagnostic.severity)}`,
        borderRadius: 8,
        boxShadow: "0 14px 28px rgba(23, 32, 51, 0.08)",
        marginBottom: 15,
        padding: "14px 18px",
      }}
    >
      <div style={{ alignItems: "center", display: "flex", gap: 16 }}>
        <span
          style={{
            background: severityColor(diagnostic.severity),
            borderRadius: 5,
            color: diagnostic.severity === "error" ? "#fff" : "#251c08",
            fontSize: 20,
            fontWeight: 900,
            padding: "5px 10px",
            textTransform: "uppercase",
          }}
        >
          {diagnostic.severity}
        </span>
        <span style={{ color: colors.blue, fontSize: 22, fontWeight: 850 }}>{diagnostic.category}</span>
      </div>
      <div style={{ fontFamily: monoStack, fontSize: 26, fontWeight: 850, marginTop: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {diagnostic.plugin}/{diagnostic.rule}
      </div>
      <div style={{ color: colors.muted, fontSize: 21, lineHeight: 1.2, marginTop: 7 }}>{truncate(diagnostic.message, 130)}</div>
      <div style={{ color: colors.ink, fontFamily: monoStack, fontSize: 22, fontWeight: 800, marginTop: 10 }}>
        {diagnostic.filePath}:{diagnostic.line}
      </div>
    </div>
  );
};

const HeroScene = ({ data }: SceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({ frame, fps, config: { damping: 18, stiffness: 80 } });
  return (
    <Chrome eyebrow="README demo" title="A real Vue fixture, scanned live before rendering">
      <div style={{ display: "grid", gap: 38, gridTemplateColumns: "minmax(0, 1.08fr) minmax(0, 0.92fr)", margin: "56px 72px" }}>
        <div style={{ ...appear(frame, 3), minWidth: 0, transform: `scale(${0.97 + scale * 0.03})` }}>
          <SourcePanel lines={data.sourceLines} />
        </div>
        <div style={{ minWidth: 0, paddingTop: 38 }}>
          <div style={{ ...appear(frame, 10), fontSize: 44, fontWeight: 900, lineHeight: 1.06 }}>
            No screenshots. The frame uses fixture code and CLI output from this repo.
          </div>
          <div
            style={{
              ...appear(frame, 27),
              borderTop: `3px solid ${colors.ink}`,
              color: colors.muted,
              fontSize: 28,
              lineHeight: 1.32,
              marginTop: 38,
              paddingTop: 26,
            }}
          >
            The render script runs Vue Doctor against <strong>fixtures/vue-vite</strong>, captures diagnostics, then Remotion animates the result.
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 34 }}>
            {["Vue 3", "Vite", "Security", "Reactivity", "CI"].map((item, index) => (
              <span
                key={item}
                style={{
                  ...appear(frame, 42 + index * 4, 10),
                  border: `2px solid ${colors.ink}`,
                  borderRadius: 6,
                  fontSize: 24,
                  fontWeight: 850,
                  padding: "11px 15px",
                }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Chrome>
  );
};

const TerminalScene = ({ data }: SceneProps) => {
  const frame = useCurrentFrame();
  const outputStart = 66;
  const visibleLines = Math.floor(fit(frame - outputStart, [0, 150], [0, data.verboseOutput.length]));
  return (
    <Chrome eyebrow="Command output" title="The report is captured from node bin/vue-doctor.js fixtures/vue-vite --verbose">
      <div style={{ display: "grid", gap: 38, gridTemplateColumns: "1fr 390px", margin: "54px 72px" }}>
        <Shell label="local terminal">
          <div style={{ height: 710, padding: "34px 40px" }}>
            <TypedCommand command={data.commands.verbose} delay={8} />
            <div style={{ fontSize: 25, lineHeight: "36px", marginTop: 30 }}>
              {data.verboseOutput.slice(0, visibleLines).map((line, index) => (
                <div
                  key={`${line}-${index}`}
                  style={{
                    color: line.startsWith("x ")
                      ? "#fb7185"
                      : line.startsWith("! ")
                        ? "#fbbf24"
                        : line.includes("/100")
                          ? "#7dd3fc"
                          : line.startsWith("  src/")
                            ? "#94a3b8"
                            : "#dbe4ef",
                    fontWeight: line.includes("/100") || line.startsWith("Vue Doctor") ? 850 : 550,
                    minHeight: 36,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "pre",
                  }}
                >
                  {truncate(line, 92)}
                </div>
              ))}
            </div>
          </div>
        </Shell>
        <div style={{ display: "grid", gap: 18 }}>
          <Metric label="Score" value={`${data.summary.score}/100`} tone={colors.yellow} delay={35} />
          <Metric label="Errors" value={String(data.summary.errorCount)} tone={colors.red} delay={47} />
          <Metric label="Warnings" value={String(data.summary.warningCount)} tone={colors.yellow} delay={59} />
          <Metric label="Files" value={String(data.summary.affectedFileCount)} tone={colors.blue} delay={71} />
        </div>
      </div>
    </Chrome>
  );
};

const Metric = ({ delay, label, tone, value }: { delay: number; label: string; tone: string; value: string }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        ...appear(frame, delay),
        background: colors.panel,
        border: `2px solid ${colors.ink}`,
        borderRadius: 8,
        minHeight: 150,
        padding: "24px 26px",
      }}
    >
      <div style={{ color: colors.muted, fontSize: 24, fontWeight: 800, textTransform: "uppercase" }}>{label}</div>
      <div style={{ color: tone, fontSize: 58, fontWeight: 950, lineHeight: 1.1, marginTop: 12 }}>{value}</div>
    </div>
  );
};

const DiagnosticsScene = ({ data }: SceneProps) => (
  <Chrome eyebrow="Line-level findings" title="Each card below comes from the JSON report">
    <div style={{ display: "grid", gap: 34, gridTemplateColumns: "1fr 1fr", margin: "48px 72px" }}>
      <div>
        {data.diagnostics
          .filter((diagnostic) => diagnostic.severity === "error")
          .slice(0, 3)
          .map((diagnostic, index) => (
            <FindingCard key={`${diagnostic.plugin}-${diagnostic.rule}-${diagnostic.line}`} diagnostic={diagnostic} index={index} />
          ))}
      </div>
      <div>
        {data.diagnostics
          .filter((diagnostic) => diagnostic.severity === "warning")
          .filter((diagnostic) => diagnostic.plugin === "vue-doctor")
          .slice(0, 3)
          .map((diagnostic, index) => (
            <FindingCard key={`${diagnostic.plugin}-${diagnostic.rule}-${diagnostic.line}`} diagnostic={diagnostic} index={index + 2} />
          ))}
      </div>
    </div>
  </Chrome>
);

const JsonScene = ({ data }: SceneProps) => {
  const frame = useCurrentFrame();
  const json = JSON.stringify(
    {
      ok: true,
      summary: data.summary,
      sample: data.diagnostics.slice(0, 3).map((diagnostic) => ({
        rule: `${diagnostic.plugin}/${diagnostic.rule}`,
        severity: diagnostic.severity,
        line: diagnostic.line,
      })),
    },
    null,
    2,
  );
  const jsonLines = json.split("\n");
  return (
    <Chrome eyebrow="Automation" title="The same scan gives agents and CI machine-readable output">
      <div style={{ display: "grid", gap: 42, gridTemplateColumns: "1fr 1fr", margin: "58px 72px" }}>
        <Shell label="score">
          <div style={{ height: 630, padding: "42px 46px" }}>
            <TypedCommand command={data.commands.score} delay={6} fontSize={24} />
            <div style={{ ...appear(frame, 66), color: "#7dd3fc", fontSize: 118, fontWeight: 950, marginTop: 78 }}>
              {data.scoreOutput}
            </div>
            <div style={{ ...appear(frame, 82), color: "#cbd5e1", fontSize: 32, marginTop: 20 }}>single integer for release gates</div>
          </div>
        </Shell>
        <Shell label="json">
          <div style={{ height: 630, padding: "34px 40px" }}>
            <TypedCommand command={data.commands.json} delay={22} fontSize={22} />
            <div style={{ color: "#a7f3d0", fontSize: 24, lineHeight: "35px", marginTop: 30, whiteSpace: "pre" }}>
              {jsonLines.slice(0, Math.floor(fit(frame - 86, [0, 80], [0, jsonLines.length]))).join("\n")}
            </div>
          </div>
        </Shell>
      </div>
    </Chrome>
  );
};

const AgentScene = ({ data }: SceneProps) => {
  const frame = useCurrentFrame();
  return (
    <Chrome eyebrow="Agent-ready" title="The demo points agents at the exact fixes Vue Doctor found">
      <div style={{ display: "grid", gap: 46, gridTemplateColumns: "0.9fr 1.1fr", margin: "64px 72px" }}>
        <div style={{ ...appear(frame, 4) }}>
          <div style={{ color: colors.greenDark, fontSize: 34, fontWeight: 900 }}>Top fix targets</div>
          <div style={{ fontSize: 56, fontWeight: 950, lineHeight: 1.04, marginTop: 20 }}>
            Security errors first. Then reactivity and template warnings.
          </div>
          <div style={{ color: colors.muted, fontSize: 31, lineHeight: 1.32, marginTop: 34 }}>
            The video remains accurate when rules or messages change because it is regenerated from the CLI output.
          </div>
        </div>
        <div>
          {data.diagnostics
            .filter((diagnostic) => diagnostic.plugin === "vue-doctor")
            .slice(0, 5)
            .map((diagnostic, index) => (
              <div
                key={`${diagnostic.rule}-${diagnostic.line}`}
                style={{
                  ...appear(frame, 22 + index * 7),
                  alignItems: "center",
                  background: colors.panel,
                  border: `2px solid ${colors.line}`,
                  borderRadius: 8,
                  display: "grid",
                  gap: 20,
                  gridTemplateColumns: "68px 1fr 120px",
                  marginBottom: 16,
                  padding: "17px 22px",
                }}
              >
                <div
                  style={{
                    alignItems: "center",
                    background: severityColor(diagnostic.severity),
                    borderRadius: 8,
                    color: diagnostic.severity === "error" ? "#fff" : colors.ink,
                    display: "flex",
                    fontSize: 34,
                    fontWeight: 950,
                    height: 58,
                    justifyContent: "center",
                  }}
                >
                  {diagnostic.severity === "error" ? "x" : "!"}
                </div>
                <div>
                  <div style={{ fontFamily: monoStack, fontSize: 28, fontWeight: 900 }}>{diagnostic.rule}</div>
                  <div style={{ color: colors.muted, fontSize: 23, marginTop: 4 }}>{diagnostic.help || diagnostic.message}</div>
                </div>
                <div style={{ color: colors.blue, fontFamily: monoStack, fontSize: 26, fontWeight: 900 }}>line {diagnostic.line}</div>
              </div>
            ))}
        </div>
      </div>
    </Chrome>
  );
};

const FinalScene = ({ data }: SceneProps) => {
  const frame = useCurrentFrame();
  return (
    <Chrome eyebrow="Run locally" title="Catch risky Vue before it lands">
      <div style={{ margin: "74px 72px" }}>
        <div style={{ ...appear(frame, 4), color: colors.greenDark, fontSize: 165, fontWeight: 950, lineHeight: 0.95 }}>
          {data.summary.score}/100
        </div>
        <div style={{ ...appear(frame, 18), fontSize: 70, fontWeight: 950, lineHeight: 1.05, marginTop: 22 }}>
          {data.summary.totalDiagnosticCount} findings from one real fixture scan.
        </div>
        <Shell label="copy">
          <div style={{ height: 160, marginTop: 58, padding: "48px 56px" }}>
            <div style={{ color: "#e9eef7", fontSize: 42, fontWeight: 850 }}>
              <span style={{ color: "#7dd3fc" }}>$ </span>npx -y vue-doctor@latest .
            </div>
          </div>
        </Shell>
      </div>
    </Chrome>
  );
};

export const VueDoctorDemo = ({ data }: SceneProps) => (
  <AbsoluteFill>
    <Sequence durationInFrames={270}>
      <HeroScene data={data} />
    </Sequence>
    <Sequence from={270} durationInFrames={450}>
      <TerminalScene data={data} />
    </Sequence>
    <Sequence from={720} durationInFrames={390}>
      <DiagnosticsScene data={data} />
    </Sequence>
    <Sequence from={1110} durationInFrames={300}>
      <JsonScene data={data} />
    </Sequence>
    <Sequence from={1410} durationInFrames={240}>
      <AgentScene data={data} />
    </Sequence>
    <Sequence from={1650} durationInFrames={150}>
      <FinalScene data={data} />
    </Sequence>
  </AbsoluteFill>
);

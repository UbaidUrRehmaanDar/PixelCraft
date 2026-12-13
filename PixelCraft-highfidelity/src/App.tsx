import { useEffect, useRef, useState } from "react"

// ── Icons ──────────────────────────────────────────────────────────
const RightArrow = ({ color = "currentColor" }: { color?: string }) => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path
      d="M1 12L12 1M12 1H5M12 1V8"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

// ── Animated primary CTA ───────────────────────────────────────────
function BookDemoBtn({
  variant = "nav",
  onClick,
}: {
  variant?: "nav" | "hero"
  onClick?: () => void
}) {
  const isNav = variant === "nav"
  const h = isNav ? 34 : 40
  return (
    <button
      onClick={onClick}
      className={isNav ? "btn-book-nav" : "btn-book-hero"}
      style={{
        display: "inline-flex",
        alignItems: "stretch",
        height: h,
        border: "none",
        cursor: "pointer",
        fontFamily: "Instrument Sans, sans-serif",
        fontSize: 14,
        fontWeight: 500,
        padding: 0,
        background: isNav ? "#0043CA" : "#fff",
        color: isNav ? "#fff" : "#000F2E",
        overflow: "hidden",
        borderRadius: 0,
      }}
    >
      <span
        style={{
          display: "flex",
          alignItems: "center",
          padding: "0 16px 0 16px",
        }}
      >
        Open studio
      </span>
      <span
        className="arrow-slot"
        style={{
          width: h,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: isNav ? "#002ea8" : "#0043CA",
          flexShrink: 0,
          overflow: "hidden",
        }}
      >
        <span className="arrow-icon-wrap">
          <RightArrow color="#fff" />
        </span>
      </span>
    </button>
  )
}

// ── Isometric cube (platform section) ─────────────────────────────
const IsoCube = () => (
  <svg width="300" height="280" viewBox="0 0 300 280" fill="none">
    <path d="M150 244 L40 180 L150 116 L260 180 Z" fill="#0043CA" />
    <path d="M150 244 L40 180 L40 196 L150 260 Z" fill="#002fa0" />
    <path d="M150 244 L260 180 L260 196 L150 260 Z" fill="#002080" />
    <path d="M150 206 L40 142 L150 78 L260 142 Z" fill="#1255D4" />
    <path d="M150 206 L40 142 L40 158 L150 222 Z" fill="#0043CA" />
    <path d="M150 206 L260 142 L260 158 L150 222 Z" fill="#0035a0" />
    <path
      d="M150 206 L40 142"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.45"
    />
    <path
      d="M150 206 L260 142"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.45"
    />
    <path d="M150 168 L50 110 L150 52 L250 110 Z" fill="#1F63D8" />
    <path d="M150 168 L50 110 L50 126 L150 184 Z" fill="#0f53cc" />
    <path d="M150 168 L250 110 L250 126 L150 184 Z" fill="#0043CA" />
    <path
      d="M150 168 L50 110"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.55"
    />
    <path
      d="M150 168 L250 110"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.55"
    />
    <path d="M150 130 L60 78 L150 26 L240 78 Z" fill="#2D72DC" />
    <path d="M150 130 L60 78 L60 94 L150 146 Z" fill="#1a62d0" />
    <path d="M150 130 L240 78 L240 94 L150 146 Z" fill="#1055c4" />
    <path
      d="M150 130 L60 78"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.6"
    />
    <path
      d="M150 130 L240 78"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.6"
    />
    <path d="M150 92 L76 52 L150 12 L224 52 Z" fill="#3d80e0" />
    <path
      d="M150 92 L76 52"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.7"
    />
    <path
      d="M150 92 L224 52"
      stroke="white"
      strokeWidth="1.2"
      strokeOpacity="0.7"
    />
  </svg>
)

// ── Isometric analytics chart (Usage Insights) ────────────────────
const IsoBarChart = () => (
  <svg width="340" height="300" viewBox="0 0 340 300" fill="none">
    {/* Base grid platform */}
    {/* Horizontal lines going right */}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <line
        key={`hr${i}`}
        x1={70 + i * 18}
        y1={180 + i * 10}
        x2={190 + i * 18}
        y2={120 + i * 10}
        stroke="#0043CA"
        strokeWidth="0.8"
        strokeOpacity="0.6"
      />
    ))}
    {/* Horizontal lines going left */}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <line
        key={`hl${i}`}
        x1={70 + i * 18}
        y1={180 + i * 10}
        x2={70 + i * 18 - 80}
        y2={140 + i * 10}
        stroke="#0043CA"
        strokeWidth="0.8"
        strokeOpacity="0.6"
      />
    ))}
    {/* Bottom edge going right */}
    <line
      x1="70"
      y1="250"
      x2="214"
      y2="170"
      stroke="#0043CA"
      strokeWidth="1"
      strokeOpacity="0.8"
    />
    {/* Bottom edge going left */}
    <line
      x1="70"
      y1="250"
      x2="30"
      y2="210"
      stroke="#0043CA"
      strokeWidth="1"
      strokeOpacity="0.8"
    />
    {/* Right edge going up */}
    <line
      x1="214"
      y1="170"
      x2="174"
      y2="130"
      stroke="#0043CA"
      strokeWidth="1"
      strokeOpacity="0.8"
    />

    {/* Bars rising from the grid */}
    {[
      { bx: 110, by: 220, h: 60, w: 16 },
      { bx: 130, by: 210, h: 90, w: 16 },
      { bx: 150, by: 215, h: 50, w: 16 },
      { bx: 170, by: 205, h: 110, w: 16 },
      { bx: 190, by: 200, h: 75, w: 16 },
      { bx: 145, by: 195, h: 130, w: 14 },
      { bx: 162, by: 192, h: 145, w: 14 },
    ].map((bar, i) => (
      <g key={i}>
        {/* Front face */}
        <rect
          x={bar.bx - bar.w / 2}
          y={bar.by - bar.h}
          width={bar.w}
          height={bar.h}
          fill="#0043CA"
          fillOpacity="0.85"
        />
        {/* Top face (parallelogram) */}
        <path
          d={`M${bar.bx - bar.w / 2} ${bar.by - bar.h} L${bar.bx - bar.w / 2 + 8} ${bar.by - bar.h - 5} L${bar.bx + bar.w / 2 + 8} ${bar.by - bar.h - 5} L${bar.bx + bar.w / 2} ${bar.by - bar.h} Z`}
          fill="#3d80e0"
        />
        {/* Right face */}
        <path
          d={`M${bar.bx + bar.w / 2} ${bar.by - bar.h} L${bar.bx + bar.w / 2 + 8} ${bar.by - bar.h - 5} L${bar.bx + bar.w / 2 + 8} ${bar.by - 5} L${bar.bx + bar.w / 2} ${bar.by} Z`}
          fill="#1a62d0"
        />
        {/* Top edge highlight */}
        <line
          x1={bar.bx - bar.w / 2}
          y1={bar.by - bar.h}
          x2={bar.bx + bar.w / 2}
          y2={bar.by - bar.h}
          stroke="white"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
      </g>
    ))}

    {/* Line chart overlay - mountain terrain */}
    <polyline
      points="90,195 108,175 128,155 142,140 158,118 172,105 186,115 200,128 215,140"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
      strokeOpacity="0.7"
    />
    {/* Area fill below line */}
    <polygon
      points="90,220 90,195 108,175 128,155 142,140 158,118 172,105 186,115 200,128 215,140 215,200"
      fill="#0043CA"
      fillOpacity="0.3"
    />
  </svg>
)

// ── Globe illustration (Talent Search) ────────────────────────────
const GlobeIllustration = () => (
  <svg width="240" height="240" viewBox="0 0 240 240" fill="none">
    {/* Outer circle */}
    <circle
      cx="120"
      cy="120"
      r="105"
      stroke="rgba(255,255,255,0.65)"
      strokeWidth="1.2"
    />

    {/* Latitude lines */}
    <ellipse
      cx="120"
      cy="120"
      rx="105"
      ry="26"
      stroke="rgba(255,255,255,0.3)"
      strokeWidth="0.8"
    />
    <ellipse
      cx="120"
      cy="72"
      rx="91"
      ry="22"
      stroke="rgba(255,255,255,0.25)"
      strokeWidth="0.8"
    />
    <ellipse
      cx="120"
      cy="168"
      rx="91"
      ry="22"
      stroke="rgba(255,255,255,0.25)"
      strokeWidth="0.8"
    />
    <ellipse
      cx="120"
      cy="33"
      rx="53"
      ry="13"
      stroke="rgba(255,255,255,0.18)"
      strokeWidth="0.7"
    />
    <ellipse
      cx="120"
      cy="207"
      rx="53"
      ry="13"
      stroke="rgba(255,255,255,0.18)"
      strokeWidth="0.7"
    />

    {/* Longitude lines */}
    <ellipse
      cx="120"
      cy="120"
      rx="48"
      ry="105"
      stroke="rgba(255,255,255,0.25)"
      strokeWidth="0.8"
    />
    <ellipse
      cx="120"
      cy="120"
      rx="86"
      ry="105"
      stroke="rgba(255,255,255,0.22)"
      strokeWidth="0.8"
    />

    {/* Compass bearing labels */}
    <text
      x="120"
      y="8"
      textAnchor="middle"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="9.5"
      letterSpacing="0.05em"
    >
      000
    </text>
    <text
      x="233"
      y="124"
      textAnchor="start"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="9.5"
    >
      090
    </text>
    <text
      x="7"
      y="124"
      textAnchor="end"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="9.5"
    >
      270
    </text>
    <text
      x="120"
      y="237"
      textAnchor="middle"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="9.5"
    >
      180
    </text>

    {/* Vertical tick marks at top like instruments */}
    {[104, 112, 120, 128, 136].map((x, i) => (
      <line
        key={i}
        x1={x}
        y1="16"
        x2={x}
        y2={16 + [10, 7, 14, 7, 10][i]}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
    ))}

    {/* Highlighted data point */}
    <circle
      cx="142"
      cy="88"
      r="5"
      fill="#0043CA"
      stroke="white"
      strokeWidth="1.5"
    />
    <line
      x1="147"
      y1="86"
      x2="162"
      y2="75"
      stroke="rgba(255,255,255,0.5)"
      strokeWidth="0.8"
    />
    <rect
      x="163"
      y="64"
      width="72"
      height="16"
      fill="rgba(0,67,202,0.85)"
      rx="1"
    />
    <text
      x="167"
      y="75"
      fill="white"
      fontFamily="'Courier New',monospace"
      fontSize="8.5"
      fontWeight="500"
    >
      PIXEL 0.9412
    </text>
  </svg>
)

// ── Compass / sailboat illustration (Fairness Audit) ───────────────
const CompassIllustration = () => (
  <svg width="240" height="240" viewBox="0 0 240 240" fill="none">
    {/* Outer bezel with ticks */}
    <circle
      cx="120"
      cy="120"
      r="108"
      stroke="rgba(255,255,255,0.55)"
      strokeWidth="1.5"
    />
    {Array.from({ length: 60 }).map((_, i) => {
      const angle = (i / 60) * Math.PI * 2
      const isMajor = i % 5 === 0
      const r1 = 108,
        r2 = isMajor ? 100 : 104
      return (
        <line
          key={i}
          x1={120 + Math.cos(angle) * r1}
          y1={120 + Math.sin(angle) * r1}
          x2={120 + Math.cos(angle) * r2}
          y2={120 + Math.sin(angle) * r2}
          stroke="rgba(255,255,255,0.5)"
          strokeWidth={isMajor ? 1.5 : 0.8}
        />
      )
    })}

    {/* Compass N/S/E/W */}
    <text
      x="120"
      y="10"
      textAnchor="middle"
      fill="rgba(255,255,255,0.7)"
      fontFamily="'Courier New',monospace"
      fontSize="11"
      fontWeight="500"
    >
      N
    </text>
    <text
      x="234"
      y="124"
      textAnchor="start"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="11"
    >
      E
    </text>
    <text
      x="6"
      y="124"
      textAnchor="end"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="11"
    >
      W
    </text>
    <text
      x="120"
      y="237"
      textAnchor="middle"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="11"
    >
      S
    </text>

    {/* Wavy contour lines (topographic) */}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const r = 88 - i * 14
      const wobble = 6 + i * 2
      return (
        <circle
          key={i}
          cx="120"
          cy={120 + i * 3}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="0.9"
          strokeDasharray={`${wobble} ${wobble * 0.3}`}
        />
      )
    })}

    {/* Sailboat silhouette */}
    {/* Hull */}
    <path
      d="M96 148 Q120 158 144 148 L138 154 Q120 162 102 154 Z"
      fill="rgba(255,255,255,0.75)"
    />
    {/* Mast */}
    <line
      x1="120"
      y1="148"
      x2="120"
      y2="100"
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="1.5"
    />
    {/* Main sail */}
    <path
      d="M120 100 L120 146 L148 138 Z"
      fill="rgba(255,255,255,0.12)"
      stroke="rgba(255,255,255,0.6)"
      strokeWidth="0.8"
    />
    {/* Foresail */}
    <path
      d="M120 108 L120 142 L96 140 Z"
      fill="rgba(255,255,255,0.08)"
      stroke="rgba(255,255,255,0.4)"
      strokeWidth="0.8"
    />

    {/* Data labels */}
    <text
      x="50"
      y="170"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="8"
    >
      VERIFY PASS
    </text>
    <text
      x="148"
      y="185"
      fill="rgba(255,255,255,0.55)"
      fontFamily="'Courier New',monospace"
      fontSize="8"
    >
      ERRORS 0.00
    </text>
  </svg>
)

// ── Recruitment workflow tabs ──────────────────────────────────────
const WORKFLOW_STEPS = [
  {
    id: "post",
    label: "Write source",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>＋</span>,
  },
  {
    id: "parse",
    label: "Scan tokens",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>▤</span>,
  },
  {
    id: "rank",
    label: "Build syntax",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>◎</span>,
  },
  {
    id: "shortlist",
    label: "Check semantics",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>▣</span>,
  },
  {
    id: "interview",
    label: "Generate target",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>◇</span>,
  },
  {
    id: "decision",
    label: "Run canvas",
    icon: <span style={{ fontSize: 13, color: "#6B7280" }}>✓</span>,
  },
]

const WORKFLOW_DETAILS: Record<string, string> = {
  post: `flower.pxl · PixelCraft source\ncanvas 640, 360 · statically typed\nSource changed · compile required`,
  parse: `Lexical analysis complete\n146 tokens · 37 keywords recognized\nEvery token linked to its source span`,
  rank: `Parser and semantic gates passed\nCST · typed AST · symbol table\nNo unsupported or invented artifacts`,
  shortlist: `Three-address code generated\nBasic blocks linked into a verified CFG\nLater phases remain gated on success`,
  interview: `Registers allocated · frame laid out\nPCASM assembled and verified\nAssembly-derived JavaScript ready`,
  decision: `Program running in isolated worker\nCanvas receives bounded draw commands\nRuntime trace remains inspectable`,
}

// ── Reusable bracket tag ───────────────────────────────────────────
const BracketTag = ({
  children,
  blue,
  muted,
}: {
  children: React.ReactNode
  blue?: boolean
  muted?: boolean
}) => (
  <span
    style={{
      fontFamily: "'Courier New', monospace",
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: "0.1em",
      textTransform: "uppercase" as const,
      color: blue
        ? "#0043CA"
        : muted
          ? "rgba(255,255,255,0.45)"
          : "rgba(0,15,46,0.45)",
    }}
  >
    {children}
  </span>
)

const APPLICANTS = [
  {
    rank: "01",
    name: "Lexical analysis",
    role: "DFA + keyword trie",
    score: 92,
    confidence: "OK",
    status: "PASS",
    evidence:
      "The source was scanned into a real token stream with stable spans and line positions.",
  },
  {
    rank: "02",
    name: "Syntax + semantic",
    role: "CST · AST · symbols",
    score: 87,
    confidence: "OK",
    status: "PASS",
    evidence:
      "Grammar, types, scopes, and declarations were checked against the current program.",
  },
  {
    rank: "03",
    name: "Intermediate code",
    role: "TAC + CFG",
    score: 81,
    confidence: "OK",
    status: "PASS",
    evidence:
      "Typed instructions, basic blocks, and backpatch events preserve source traceability.",
  },
  {
    rank: "04",
    name: "Target + runtime",
    role: "PCASM · Worker · Canvas",
    score: 74,
    confidence: "READY",
    status: "READY",
    evidence:
      "Verified assembly becomes isolated JavaScript that produces bounded Canvas commands.",
  },
]

const SCORE_DIMENSIONS = [
  { label: "LEXICAL", weight: "01", score: "PASS", fill: 100 },
  { label: "SYNTAX", weight: "02", score: "PASS", fill: 100 },
  { label: "SEMANTIC", weight: "03", score: "PASS", fill: 100 },
  { label: "TARGET", weight: "06", score: "READY", fill: 90 },
]

function DashboardPreview() {
  return (
    <section
      style={{
        background: "#F8FAFC",
        padding: "72px 32px 80px",
        borderTop: "1px solid #E5E7EB",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 24,
            marginBottom: 24,
          }}
        >
          <div>
            <BracketTag blue>[ LIVE COMPILER PIPELINE ]</BracketTag>
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(28px, 4vw, 42px)",
                lineHeight: 1.1,
                letterSpacing: -0.7,
                color: "#000F2E",
                margin: "12px 0 0",
              }}
            >
              Evidence, phase by phase.
            </h2>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 13,
                fontWeight: 600,
                color: "#000F2E",
              }}
            >
              flower.pxl
            </div>
            <div
              style={{
                fontFamily: "'Courier New', monospace",
                fontSize: 10,
                letterSpacing: "0.1em",
                color: "#6B7280",
                marginTop: 4,
              }}
            >
              09 PHASES · VERIFIED NOW
            </div>
          </div>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #000F2E" }}>
          <div style={{ minWidth: 1040, background: "#fff" }}>
            <div
              style={{
                height: 52,
                display: "flex",
                alignItems: "center",
                borderBottom: "1px solid #000F2E",
              }}
            >
              <div
                style={{
                  width: 210,
                  height: "100%",
                  padding: "0 20px",
                  display: "flex",
                  alignItems: "center",
                  borderRight: "1px solid #E5E7EB",
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 500,
                  fontSize: 17,
                  color: "#0043CA",
                }}
              >
                PixelCraft
              </div>
              <div
                style={{
                  flex: 1,
                  padding: "0 22px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontFamily: "'Courier New', monospace",
                    color: "#9CA3AF",
                    fontSize: 11,
                  }}
                >
                  COMPILER /
                </span>
                <span
                  style={{
                    fontFamily: "Inter, sans-serif",
                    color: "#000F2E",
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  flower.pxl
                </span>
              </div>
              <div
                style={{
                  alignSelf: "stretch",
                  padding: "0 18px",
                  background: "#0043CA",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: "'Courier New', monospace",
                  fontSize: 10,
                  letterSpacing: "0.1em",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    background: "#fff",
                    display: "inline-block",
                  }}
                />
                OFFLINE READY
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "210px 1fr 250px",
              }}
            >
              <aside
                style={{
                  borderRight: "1px solid #E5E7EB",
                  display: "flex",
                  flexDirection: "column",
                  minHeight: 510,
                }}
              >
                <div style={{ padding: "18px 12px" }}>
                  {[
                    ["01", "Workspace", true],
                    ["02", "Tokens", false],
                    ["03", "Symbols", false],
                    ["04", "Canvas", false],
                  ].map(([num, label, active]) => (
                    <div
                      key={String(label)}
                      style={{
                        height: 42,
                        padding: "0 12px",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        background: active ? "#0043CA" : "#fff",
                        color: active ? "#fff" : "#000F2E",
                        borderBottom: active ? "none" : "1px solid #F1F5F9",
                        fontFamily: "Inter, sans-serif",
                        fontSize: 13,
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "'Courier New', monospace",
                          fontSize: 9,
                          opacity: active ? 0.7 : 0.4,
                        }}
                      >
                        {num}
                      </span>
                      {label}
                    </div>
                  ))}
                </div>
                <div style={{ flex: 1 }} />
                <div
                  className="dot-grid"
                  style={{
                    borderTop: "1px solid #E5E7EB",
                    padding: 16,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 1,
                    backgroundColor: "#E5E7EB",
                  }}
                >
                  {[
                    ["PHASES PASSED", "09"],
                    ["DIAGNOSTICS", "00"],
                    ["TOKENS", "146"],
                    ["SYMBOLS", "19"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{ background: "#fff", padding: 12 }}
                    >
                      <div
                        style={{
                          fontFamily: "'Courier New', monospace",
                          fontSize: 8,
                          letterSpacing: "0.08em",
                          color: "#6B7280",
                          marginBottom: 5,
                        }}
                      >
                        {label}
                      </div>
                      <div
                        style={{
                          fontFamily: "Poppins, sans-serif",
                          fontSize: 20,
                          fontWeight: 300,
                          color: "#0043CA",
                        }}
                      >
                        {value}
                      </div>
                    </div>
                  ))}
                </div>
              </aside>

              <main style={{ minWidth: 0 }}>
                <div
                  style={{
                    minHeight: 64,
                    padding: "12px 18px",
                    borderBottom: "1px solid #E5E7EB",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      color: "#0043CA",
                      fontFamily: "Poppins, sans-serif",
                      fontSize: 20,
                    }}
                  >
                    /
                  </span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 12,
                        color: "#000F2E",
                        fontWeight: 500,
                      }}
                    >
                      Compile the current PixelCraft source through every gate
                    </div>
                    <div
                      style={{
                        fontFamily: "'Courier New', monospace",
                        fontSize: 9,
                        letterSpacing: "0.08em",
                        color: "#9CA3AF",
                        marginTop: 4,
                      }}
                    >
                      DETERMINISTIC BUILD · VERIFIED EVIDENCE
                    </div>
                  </div>
                  <button
                    style={{
                      height: 32,
                      padding: "0 14px",
                      background: "#fff",
                      border: "1px solid #000F2E",
                      color: "#000F2E",
                      fontFamily: "Inter, sans-serif",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Inspect
                  </button>
                </div>

                <div>
                  {APPLICANTS.map((applicant) => (
                    <div
                      key={applicant.name}
                      style={{
                        padding: "17px 18px",
                        borderBottom: "1px solid #E5E7EB",
                        display: "grid",
                        gridTemplateColumns: "28px 1fr 72px",
                        gap: 12,
                        alignItems: "start",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "'Courier New', monospace",
                          fontSize: 10,
                          color: "#9CA3AF",
                          paddingTop: 2,
                        }}
                      >
                        {applicant.rank}
                      </span>
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 7,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "Inter, sans-serif",
                              fontSize: 13,
                              color: "#000F2E",
                              fontWeight: 600,
                            }}
                          >
                            {applicant.name}
                          </span>
                          <span
                            style={{
                              padding: "2px 6px",
                              background:
                                applicant.status === "NEW"
                                  ? "#D9E4F6"
                                  : "#F1F5F9",
                              color:
                                applicant.status === "NEW"
                                  ? "#0043CA"
                                  : "#6B7280",
                              fontFamily: "'Courier New', monospace",
                              fontSize: 8,
                              letterSpacing: "0.08em",
                            }}
                          >
                            {applicant.status}
                          </span>
                          <span
                            style={{
                              fontFamily: "Inter, sans-serif",
                              fontSize: 10,
                              color: "#9CA3AF",
                            }}
                          >
                            {applicant.role}
                          </span>
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontFamily: "Instrument Sans, sans-serif",
                            fontSize: 11.5,
                            lineHeight: 1.45,
                            color: "#6B7280",
                          }}
                        >
                          “{applicant.evidence}”
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            fontFamily: "Poppins, sans-serif",
                            fontSize: 22,
                            lineHeight: 1,
                            fontWeight: 300,
                            color: "#0043CA",
                          }}
                        >
                          {applicant.score}%
                        </div>
                        <div
                          style={{
                            fontFamily: "'Courier New', monospace",
                            fontSize: 8,
                            letterSpacing: "0.08em",
                            color: "#9CA3AF",
                            marginTop: 6,
                          }}
                        >
                          {applicant.confidence} STATE
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </main>

              <aside style={{ borderLeft: "1px solid #E5E7EB" }}>
                <div style={{ padding: 18, borderBottom: "1px solid #E5E7EB" }}>
                  <BracketTag>[ BUILD BREAKDOWN ]</BracketTag>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      justifyContent: "space-between",
                      marginTop: 15,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 44,
                        lineHeight: 1,
                        fontWeight: 300,
                        color: "#0043CA",
                      }}
                    >
                      92%
                    </span>
                    <span
                      style={{
                        background: "#0043CA",
                        color: "#fff",
                        padding: "4px 7px",
                        fontFamily: "'Courier New', monospace",
                        fontSize: 8,
                        letterSpacing: "0.08em",
                      }}
                    >
                      VERIFIED BUILD
                    </span>
                  </div>
                  <p
                    style={{
                      fontFamily: "Instrument Sans, sans-serif",
                      fontSize: 11,
                      lineHeight: 1.5,
                      color: "#6B7280",
                      margin: "12px 0 0",
                    }}
                  >
                    Every artifact is derived from the current source. No
                    placeholder compiler output is shown.
                  </p>
                </div>
                <div style={{ padding: "6px 18px" }}>
                  {SCORE_DIMENSIONS.map((dimension) => (
                    <div
                      key={dimension.label}
                      style={{
                        padding: "15px 0",
                        borderBottom: "1px solid #E5E7EB",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Courier New', monospace",
                            fontSize: 9,
                            letterSpacing: "0.08em",
                            color: "#6B7280",
                          }}
                        >
                          {dimension.label} · {dimension.weight}
                        </span>
                        <span
                          style={{
                            fontFamily: "Inter, sans-serif",
                            fontSize: 11,
                            fontWeight: 600,
                            color: "#000F2E",
                          }}
                        >
                          {dimension.score}
                        </span>
                      </div>
                      <div style={{ height: 4, background: "#E5E7EB" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${dimension.fill}%`,
                            background: "#0043CA",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  className="dot-grid"
                  style={{
                    margin: 18,
                    padding: 14,
                    border: "1px solid #D9E4F6",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      letterSpacing: "0.08em",
                      color: "#0043CA",
                      marginBottom: 6,
                    }}
                  >
                    [ HONEST OUTPUT ]
                  </div>
                  <div
                    style={{
                      fontFamily: "Instrument Sans, sans-serif",
                      fontSize: 11,
                      lineHeight: 1.4,
                      color: "#000F2E",
                    }}
                  >
                    PixelCraft reports “not run” when a compiler gate has not produced evidence.
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

type AppView = "landing" | "studio" | "login" | "register" | "candidate" | "candidateJobs" | "candidateApplications" | "candidateResume" | "recruiter" | "recruiterJobs" | "recruiterJobDetail"
type AccountRole = "recruiter" | "candidate"
type CandidateView = "candidate" | "candidateJobs" | "candidateApplications" | "candidateResume"
type RecruiterView = "recruiter" | "recruiterJobs" | "recruiterJobDetail"

function WorkspaceBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode
  tone?: "neutral" | "accent" | "good" | "warn" | "bad"
}) {
  const palette = {
    neutral: { background: "#F1F5F9", color: "#6B7280" },
    accent: { background: "#D9E4F6", color: "#0043CA" },
    good: { background: "#E8F7ED", color: "#087A3E" },
    warn: { background: "#FFF4D8", color: "#946200" },
    bad: { background: "#FDE8E8", color: "#B42318" },
  }[tone]

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 23,
        padding: "2px 8px",
        background: palette.background,
        color: palette.color,
        fontFamily: "'Courier New', monospace",
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: "0.07em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </span>
  )
}

function WorkspaceSelect({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string label: string }>
  ariaLabel: string
}) {
  return (
    <div
      className="workspace-control"
      style={{
        height: 40,
        position: "relative",
        border: "1px solid #C8CDD6",
        background: "#fff",
      }}
    >
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        style={{
          width: "100%",
          height: "100%",
          padding: "0 46px 0 12px",
          border: 0,
          borderRadius: 0,
          outline: 0,
          appearance: "none",
          background: "transparent",
          color: "#000F2E",
          fontFamily: "Inter, sans-serif",
          fontSize: 11,
          cursor: "pointer",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        style={{
          width: 38,
          position: "absolute",
          inset: "0 0 0 auto",
          borderLeft: "1px solid #D8DDE6",
          background: "#EEF3FB",
          color: "#0043CA",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          fontFamily: "Inter, sans-serif",
          fontSize: 13,
        }}
      >
        ↓
      </span>
    </div>
  )
}

function WorkspaceDateInput({
  value,
  onChange,
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  ariaLabel: string
}) {
  return (
    <div
      className="workspace-control"
      style={{
        height: 40,
        display: "flex",
        alignItems: "center",
        border: "1px solid #C8CDD6",
        background: "#fff",
      }}
    >
      <span
        style={{
          alignSelf: "stretch",
          padding: "0 9px",
          borderRight: "1px solid #D8DDE6",
          background: "#F8FAFC",
          color: "#6B7280",
          display: "flex",
          alignItems: "center",
          fontFamily: "'Courier New', monospace",
          fontSize: 8,
          letterSpacing: "0.06em",
          whiteSpace: "nowrap",
        }}
      >
        SINCE
      </span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        style={{
          flex: 1,
          minWidth: 0,
          height: "100%",
          padding: "0 10px",
          border: 0,
          borderRadius: 0,
          outline: 0,
          color: value ? "#000F2E" : "#6B7280",
          background: "#fff",
          colorScheme: "light",
          fontFamily: "Inter, sans-serif",
          fontSize: 10,
          cursor: "pointer",
        }}
      />
    </div>
  )
}

function WorkspaceCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section
      className="workspace-card"
      style={{ border: "1px solid #D8DDE6", background: "#fff" }}
    >
      <header
        style={{
          minHeight: 68,
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          borderBottom: "1px solid #E5E7EB",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontFamily: "Poppins, sans-serif",
              fontSize: 17,
              fontWeight: 400,
              color: "#000F2E",
            }}
          >
            {title}
          </h2>
          {subtitle && (
            <p
              style={{
                margin: "3px 0 0",
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 12,
                color: "#6B7280",
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function CandidateStatCard({
  label,
  value,
  hint,
  index,
}: {
  label: string
  value: string
  hint: string
  index: string
}) {
  return (
    <div
      style={{
        minHeight: 132,
        padding: 18,
        background: "#fff",
        border: "1px solid #D8DDE6",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontFamily: "'Courier New', monospace",
            fontSize: 9,
            letterSpacing: "0.08em",
            color: "#6B7280",
          }}
        >
          [ {label.toUpperCase()} ]
        </span>
        <span
          style={{
            fontFamily: "'Courier New', monospace",
            fontSize: 9,
            color: "#B3BAC6",
          }}
        >
          {index}
        </span>
      </div>
      <div>
        <div
          style={{
            fontFamily: "Poppins, sans-serif",
            fontSize: 38,
            lineHeight: 1,
            fontWeight: 300,
            color: "#0043CA",
          }}
        >
          {value}
        </div>
        <div
          style={{
            marginTop: 8,
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 12,
            color: "#6B7280",
          }}
        >
          {hint}
        </div>
      </div>
    </div>
  )
}

function CandidateShell({
  children,
  onSignOut,
  onUnavailable,
  activePage,
  onNavigate,
}: {
  children: React.ReactNode
  onSignOut: () => void
  onUnavailable: (label: string) => void
  activePage: "dashboard" | "jobs" | "applications" | "resume"
  onNavigate: (view: CandidateView) => void
}) {
  const navItems = [
    ["01", "Dashboard", "dashboard"],
    ["02", "Browse jobs", "jobs"],
    ["03", "My applications", "applications"],
    ["04", "My resume", "resume"],
  ] as const

  return (
    <div
      className="workspace-shell screen-enter"
      style={{ minHeight: "100vh" }}
    >
      <aside
        className="workspace-sidebar"
        style={{
          width: 236,
          position: "fixed",
          inset: "0 auto 0 0",
          background: "#fff",
          color: "#000F2E",
          display: "flex",
          flexDirection: "column",
          borderRight: "1px solid #D8DDE6",
          zIndex: 20,
        }}
      >
        <div
          style={{
            height: 64,
            padding: "0 22px",
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #D8DDE6",
            fontFamily: "Poppins, sans-serif",
            fontSize: 18,
            fontWeight: 500,
            color: "#0043CA",
          }}
        >
          Match.Wise
        </div>
        <div className="workspace-nav" style={{ padding: "22px 14px 12px" }}>
          <div
            style={{
              padding: "0 8px 14px",
              fontFamily: "'Courier New', monospace",
              fontSize: 9,
              letterSpacing: "0.1em",
              color: "#9CA3AF",
            }}
          >
            [ CANDIDATE WORKSPACE ]
          </div>
          {navItems.map(([index, label, page]) => {
            const active = activePage === page
            return (
              <button
                key={label}
                className={`workspace-nav-button${active ? " active" : ""}`}
                onClick={() => {
                  if (page === "dashboard") onNavigate("candidate")
                  else if (page === "jobs") onNavigate("candidateJobs")
                  else if (page === "applications")
                    onNavigate("candidateApplications")
                  else if (page === "resume") onNavigate("candidateResume")
                  else onUnavailable(label)
                }}
                style={{
                  width: "100%",
                  height: 44,
                  padding: "0 12px",
                  border: 0,
                  borderRadius: 0,
                  background: active ? "#0043CA" : "transparent",
                  color: active ? "#fff" : "#374151",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: "Inter, sans-serif",
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  cursor: active ? "default" : "pointer",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 18,
                    fontFamily: "'Courier New', monospace",
                    fontSize: 9,
                    opacity: 0.55,
                  }}
                >
                  {index}
                </span>
                {label}
              </button>
            )
          })}
        </div>
        <div
          className="workspace-quick-actions"
          style={{
            margin: "2px 14px 14px",
            padding: "14px 10px",
            borderTop: "1px solid #E5E7EB",
            borderBottom: "1px solid #E5E7EB",
          }}
        >
          <div
            style={{
              marginBottom: 9,
              fontFamily: "'Courier New', monospace",
              fontSize: 8,
              letterSpacing: "0.08em",
              color: "#9CA3AF",
            }}
          >
            [ QUICK ACTIONS ]
          </div>
          <button
            onClick={() => onNavigate("candidateJobs")}
            style={{
              width: "100%",
              height: 34,
              padding: "0 10px",
              border: "1px solid #D9E4F6",
              borderRadius: 0,
              background: "#EEF3FB",
              color: "#0043CA",
              textAlign: "left",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Find a job
          </button>
          <button
            onClick={() => onNavigate("candidateResume")}
            style={{
              width: "100%",
              height: 34,
              marginTop: 6,
              padding: "0 10px",
              border: "1px solid #C8CDD6",
              borderRadius: 0,
              background: "#fff",
              color: "#000F2E",
              textAlign: "left",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            ↑ Update resume
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <div
          className="plus-grid workspace-ai-status"
          style={{
            padding: 18,
            borderTop: "1px solid #D8DDE6",
            backgroundImage:
              "radial-gradient(circle, #D1D5DB 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        >
          <WorkspaceBadge tone="good">AI matching active</WorkspaceBadge>
          <p
            style={{
              margin: "10px 0 0",
              fontFamily: "Instrument Sans, sans-serif",
              fontSize: 11,
              lineHeight: 1.45,
              color: "#6B7280",
            }}
          >
            Recommendations assist your search. Recruiters make every decision.
          </p>
        </div>
        <div
          className="workspace-sidebar-user"
          style={{
            padding: 14,
            borderTop: "1px solid #D8DDE6",
            display: "grid",
            gridTemplateColumns: "34px 1fr auto",
            gap: 9,
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "#D9E4F6",
              color: "#0043CA",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            ML
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 11,
                fontWeight: 600,
                color: "#000F2E",
              }}
            >
              Marcus Lee
            </div>
            <div
              style={{
                marginTop: 2,
                fontFamily: "Inter, sans-serif",
                fontSize: 9,
                color: "#9CA3AF",
              }}
            >
              Candidate
            </div>
          </div>
          <button
            className="danger-button"
            onClick={onSignOut}
            aria-label="Sign out"
            style={{
              width: 30,
              height: 30,
              border: "1px solid #C8CDD6",
              borderRadius: 0,
              background: "#fff",
              color: "#6B7280",
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            ↪
          </button>
        </div>
      </aside>

      <div className="workspace-content" style={{ marginLeft: 236 }}>
        <header
          style={{
            height: 64,
            padding: "0 28px",
            background: "#fff",
            borderBottom: "1px solid #D8DDE6",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: "'Courier New', monospace",
              fontSize: 10,
              letterSpacing: "0.08em",
              color: "#6B7280",
            }}
          >
            CANDIDATE /{" "}
            {activePage === "dashboard"
              ? "DASHBOARD"
              : activePage === "jobs"
                ? "BROWSE JOBS"
                : activePage === "applications"
                  ? "MY APPLICATIONS"
                  : "MY RESUME"}
          </div>
          <div
            className="workspace-top-actions"
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <button
              onClick={() => onUnavailable("Workspace search")}
              style={{
                height: 34,
                padding: "0 11px",
                border: "1px solid #C8CDD6",
                borderRadius: 0,
                background: "#fff",
                color: "#6B7280",
                fontFamily: "Inter, sans-serif",
                fontSize: 10,
                cursor: "pointer",
              }}
            >
              / Search
            </button>
            <span
              className="workspace-top-date"
              style={{
                fontFamily: "'Courier New', monospace",
                fontSize: 9,
                color: "#9CA3AF",
                letterSpacing: "0.05em",
              }}
            >
              NOV 09, 2026
            </span>
            <button
              onClick={() => onUnavailable("Notifications")}
              aria-label="Notifications"
              style={{
                width: 34,
                height: 34,
                border: "1px solid #C8CDD6",
                borderRadius: 0,
                background: "#fff",
                color: "#0043CA",
                position: "relative",
                cursor: "pointer",
              }}
            >
              ◇
              <span
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  width: 5,
                  height: 5,
                  background: "#0043CA",
                }}
              />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}

function CandidateDashboard({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: CandidateView) => void
}) {
  const [notice, setNotice] = useState("")
  const applications = [
    {
      role: "Backend Developer",
      company: "Northstar Systems",
      date: "Nov 05",
      stage: "Recruiter review",
      tone: "accent" as const,
    },
    {
      role: "Platform Engineer",
      company: "Vertex Labs",
      date: "Nov 02",
      stage: "Interview",
      tone: "good" as const,
    },
    {
      role: "Python Developer",
      company: "Orbit Commerce",
      date: "Oct 28",
      stage: "Assessed",
      tone: "warn" as const,
    },
  ]
  const recommendations = [
    {
      title: "Senior Python Engineer",
      company: "Atlas Cloud",
      location: "Hybrid · Colombo",
      score: 94,
      skills: ["Python", "Django", "Docker"],
    },
    {
      title: "Backend API Engineer",
      company: "Beacon Finance",
      location: "Remote",
      score: 89,
      skills: ["REST APIs", "PostgreSQL", "Python"],
    },
    {
      title: "Platform Developer",
      company: "Harbor Tech",
      location: "On-site · Kandy",
      score: 84,
      skills: ["Docker", "CI/CD", "SQL"],
    },
  ]

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  return (
    <CandidateShell
      activePage="dashboard"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 56px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 24,
              marginBottom: 26,
            }}
          >
            <div>
              <BracketTag blue>[ YOUR JOB SEARCH ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                Good morning, Marcus.
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Track your applications and discover roles matched to verified
                skills.
              </p>
            </div>
            <button
              onClick={() => onNavigate("candidateJobs")}
              style={{
                height: 40,
                padding: "0 16px",
                border: 0,
                borderRadius: 0,
                background: "#0043CA",
                color: "#fff",
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Browse open roles
            </button>
          </div>

          <div
            className="candidate-stats"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 14,
              marginBottom: 18,
            }}
          >
            <CandidateStatCard
              index="01"
              label="Total applications"
              value="08"
              hint="Across 7 companies"
            />
            <CandidateStatCard
              index="02"
              label="In progress"
              value="05"
              hint="Awaiting a final decision"
            />
            <CandidateStatCard
              index="03"
              label="Interviews"
              value="02"
              hint="One scheduled this week"
            />
          </div>

          <div
            className="candidate-dashboard-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.65fr) minmax(280px, 0.8fr)",
              gap: 18,
              marginBottom: 18,
            }}
          >
            <WorkspaceCard
              title="Recent applications"
              subtitle="Your latest submitted roles and current stages"
              action={
                <button
                  onClick={() => showUnavailable("My applications")}
                  style={{
                    border: 0,
                    padding: 0,
                    background: "transparent",
                    color: "#0043CA",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  View all
                </button>
              }
            >
              {applications.map((application, index) => (
                <div
                  key={application.role}
                  style={{
                    minHeight: 76,
                    padding: "14px 18px",
                    display: "grid",
                    gridTemplateColumns: "28px 1fr auto",
                    alignItems: "center",
                    gap: 12,
                    borderBottom:
                      index < applications.length - 1
                        ? "1px solid #E5E7EB"
                        : "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      color: "#9CA3AF",
                    }}
                  >
                    0{index + 1}
                  </span>
                  <div>
                    <div
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#000F2E",
                      }}
                    >
                      {application.role}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 11,
                        color: "#6B7280",
                      }}
                    >
                      {application.company} · Applied {application.date}
                    </div>
                  </div>
                  <WorkspaceBadge tone={application.tone}>
                    {application.stage}
                  </WorkspaceBadge>
                </div>
              ))}
            </WorkspaceCard>

            <WorkspaceCard
              title="Your resume"
              subtitle="Used for recommendations"
            >
              <div style={{ padding: 18 }}>
                <div
                  className="dot-grid"
                  style={{
                    minHeight: 106,
                    padding: 16,
                    border: "1px solid #D9E4F6",
                    backgroundColor: "#fff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      alignItems: "flex-start",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#000F2E",
                        }}
                      >
                        Marcus-Lee-Resume.pdf
                      </div>
                      <div
                        style={{
                          marginTop: 5,
                          fontFamily: "Instrument Sans, sans-serif",
                          fontSize: 11,
                          color: "#6B7280",
                        }}
                      >
                        3 pages · 1.8 MB
                      </div>
                    </div>
                    <WorkspaceBadge tone="good">Parsed</WorkspaceBadge>
                  </div>
                  <div
                    style={{
                      marginTop: 18,
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      letterSpacing: "0.07em",
                      color: "#0043CA",
                    }}
                  >
                    12 SKILLS · UPDATED NOV 04
                  </div>
                </div>
                <button
                  onClick={() => onNavigate("candidateResume")}
                  style={{
                    width: "100%",
                    height: 36,
                    marginTop: 12,
                    border: "1px solid #000F2E",
                    borderRadius: 0,
                    background: "#fff",
                    color: "#000F2E",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Review resume
                </button>
              </div>
            </WorkspaceCard>
          </div>

          <WorkspaceCard
            title="Recommended for your skills"
            subtitle="Semantic matches from your verified resume evidence"
            action={
              <WorkspaceBadge tone="accent">Updated today</WorkspaceBadge>
            }
          >
            <div
              className="recommendation-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
              }}
            >
              {recommendations.map((job, index) => (
                <article
                  className="recommendation-card"
                  key={job.title}
                  style={{
                    minHeight: 220,
                    padding: 18,
                    borderRight:
                      index < recommendations.length - 1
                        ? "1px solid #E5E7EB"
                        : "none",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 12,
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          margin: 0,
                          fontFamily: "Poppins, sans-serif",
                          fontSize: 15,
                          lineHeight: 1.35,
                          fontWeight: 400,
                          color: "#000F2E",
                        }}
                      >
                        {job.title}
                      </h3>
                      <div
                        style={{
                          marginTop: 5,
                          fontFamily: "Instrument Sans, sans-serif",
                          fontSize: 11,
                          color: "#6B7280",
                        }}
                      >
                        {job.company} · {job.location}
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 24,
                        lineHeight: 1,
                        fontWeight: 300,
                        color: "#0043CA",
                      }}
                    >
                      {job.score}%
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 5,
                      flexWrap: "wrap",
                      marginTop: 20,
                    }}
                  >
                    {job.skills.map((skill) => (
                      <WorkspaceBadge key={skill} tone="neutral">
                        {skill}
                      </WorkspaceBadge>
                    ))}
                  </div>
                  <div style={{ flex: 1 }} />
                  <button
                    onClick={() => showUnavailable("Job detail")}
                    style={{
                      alignSelf: "flex-start",
                      marginTop: 18,
                      padding: 0,
                      border: 0,
                      background: "transparent",
                      color: "#0043CA",
                      fontFamily: "Inter, sans-serif",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    View role →
                  </button>
                </article>
              ))}
            </div>
          </WorkspaceCard>
        </div>
      </main>

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 60,
            maxWidth: 320,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </CandidateShell>
  )
}

const OPEN_JOBS = [
  {
    id: "backend-developer",
    title: "Backend Developer",
    department: "Engineering",
    type: "Full-time",
    location: "Hybrid · Colombo",
    salary: "LKR 350K–500K / month",
    applicants: 24,
    posted: "Posted 2 days ago",
    summary:
      "Build reliable Python services and APIs for a fast-growing financial platform.",
    skills: ["Python", "Django", "PostgreSQL", "Docker"],
    match: 92,
  },
  {
    id: "platform-engineer",
    title: "Platform Engineer",
    department: "Infrastructure",
    type: "Full-time",
    location: "Remote",
    salary: "LKR 400K–580K / month",
    applicants: 18,
    posted: "Posted 4 days ago",
    summary:
      "Improve developer infrastructure, deployment pipelines, and cloud reliability.",
    skills: ["Docker", "Kubernetes", "CI/CD", "Python"],
    match: 88,
  },
  {
    id: "api-engineer",
    title: "Backend API Engineer",
    department: "Product Engineering",
    type: "Full-time",
    location: "On-site · Kandy",
    salary: "LKR 300K–430K / month",
    applicants: 31,
    posted: "Posted 1 week ago",
    summary:
      "Design secure REST APIs and data services used by customer-facing products.",
    skills: ["REST APIs", "PostgreSQL", "Python", "Testing"],
    match: 86,
  },
  {
    id: "data-engineer",
    title: "Data Engineer",
    department: "Data & Intelligence",
    type: "Full-time",
    location: "Hybrid · Colombo",
    salary: "LKR 380K–540K / month",
    applicants: 16,
    posted: "Posted 5 days ago",
    summary:
      "Develop production data pipelines and trusted datasets for analytics teams.",
    skills: ["Python", "SQL", "ETL", "Airflow"],
    match: 79,
  },
  {
    id: "python-developer",
    title: "Python Developer",
    department: "Solutions",
    type: "Contract",
    location: "Remote",
    salary: "LKR 280K–380K / month",
    applicants: 42,
    posted: "Posted 8 days ago",
    summary:
      "Deliver backend integrations and automation for enterprise implementation teams.",
    skills: ["Python", "FastAPI", "SQL", "Git"],
    match: 76,
  },
]

function CandidateBrowseJobs({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: CandidateView) => void
}) {
  const [query, setQuery] = useState("")
  const [selectedJob, setSelectedJob] =
    useState<typeof OPEN_JOBS[number] | null>(null)
  const [selectedResume, setSelectedResume] = useState("primary")
  const [appliedJobs, setAppliedJobs] = useState(
    () => new Set(["api-engineer"]),
  )
  const [notice, setNotice] = useState("")

  const filteredJobs = OPEN_JOBS.filter((job) => {
    const searchable =
      `${job.title} ${job.department} ${job.location}`.toLowerCase()
    return searchable.includes(query.trim().toLowerCase())
  })

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const submitApplication = () => {
    if (!selectedJob) return
    const title = selectedJob.title
    setAppliedJobs((current) => new Set([...current, selectedJob.id]))
    setSelectedJob(null)
    setNotice(`Application submitted for ${title}.`)
    window.setTimeout(() => setNotice(""), 3000)
  }

  return (
    <CandidateShell
      activePage="jobs"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <BracketTag blue>[ OPEN OPPORTUNITIES ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                Browse jobs
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Find open roles and apply with your verified resume.
              </p>
            </div>
            <WorkspaceBadge tone="accent">
              {OPEN_JOBS.length} open roles
            </WorkspaceBadge>
          </div>

          <div
            style={{
              marginBottom: 18,
              padding: 14,
              border: "1px solid #D8DDE6",
              background: "#fff",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span
              style={{
                color: "#0043CA",
                fontFamily: "Poppins, sans-serif",
                fontSize: 22,
              }}
            >
              /
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, team, or location"
              aria-label="Search jobs"
              style={{
                flex: 1,
                minWidth: 0,
                height: 38,
                padding: "0 2px",
                border: 0,
                outline: 0,
                background: "#fff",
                color: "#000F2E",
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 14,
              }}
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                style={{
                  height: 30,
                  padding: "0 10px",
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#6B7280",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 10,
                  cursor: "pointer",
                }}
              >
                Clear
              </button>
            )}
          </div>

          <div
            style={{
              padding: "12px 15px",
              marginBottom: 18,
              borderLeft: "3px solid #0043CA",
              background: "#EEF3FB",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <p
              style={{
                margin: 0,
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 12,
                lineHeight: 1.45,
                color: "#000F2E",
              }}
            >
              Match scores help you discover relevant work. A human recruiter
              reviews every application—AI never auto-rejects.
            </p>
            <WorkspaceBadge tone="accent">Human decision</WorkspaceBadge>
          </div>

          {filteredJobs.length ? (
            <div className="jobs-grid">
              {filteredJobs.map((job) => {
                const hasApplied = appliedJobs.has(job.id)
                return (
                  <article
                    key={job.id}
                    style={{
                      border: "1px solid #D8DDE6",
                      background: "#fff",
                      padding: 20,
                      display: "flex",
                      flexDirection: "column",
                      minHeight: 310,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 16,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                            marginBottom: 10,
                          }}
                        >
                          <WorkspaceBadge tone="neutral">
                            {job.department}
                          </WorkspaceBadge>
                          <WorkspaceBadge tone="good">
                            {job.type}
                          </WorkspaceBadge>
                        </div>
                        <h2
                          style={{
                            margin: 0,
                            fontFamily: "Poppins, sans-serif",
                            fontSize: 20,
                            lineHeight: 1.25,
                            fontWeight: 400,
                            color: "#000F2E",
                          }}
                        >
                          {job.title}
                        </h2>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            fontFamily: "Poppins, sans-serif",
                            fontSize: 28,
                            lineHeight: 1,
                            fontWeight: 300,
                            color: "#0043CA",
                          }}
                        >
                          {job.match}%
                        </div>
                        <div
                          style={{
                            marginTop: 4,
                            fontFamily: "'Courier New', monospace",
                            fontSize: 8,
                            letterSpacing: "0.07em",
                            color: "#9CA3AF",
                          }}
                        >
                          SKILL MATCH
                        </div>
                      </div>
                    </div>

                    <p
                      style={{
                        margin: "16px 0",
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: "#6B7280",
                      }}
                    >
                      {job.summary}
                    </p>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "8px 16px",
                        padding: "13px 0",
                        borderTop: "1px solid #E5E7EB",
                        borderBottom: "1px solid #E5E7EB",
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 11,
                        color: "#6B7280",
                      }}
                    >
                      <span>{job.location}</span>
                      <span>{job.salary}</span>
                      <span>{job.applicants} applicants</span>
                      <span>{job.posted}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 5,
                        flexWrap: "wrap",
                        marginTop: 14,
                      }}
                    >
                      {job.skills.map((skill) => (
                        <WorkspaceBadge key={skill}>{skill}</WorkspaceBadge>
                      ))}
                    </div>
                    <div style={{ flex: 1 }} />
                    <button
                      disabled={hasApplied}
                      onClick={() => setSelectedJob(job)}
                      style={{
                        width: "100%",
                        height: 40,
                        marginTop: 18,
                        border: hasApplied ? "1px solid #C8CDD6" : 0,
                        borderRadius: 0,
                        background: hasApplied ? "#F8FAFC" : "#0043CA",
                        color: hasApplied ? "#6B7280" : "#fff",
                        fontFamily: "Inter, sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: hasApplied ? "default" : "pointer",
                      }}
                    >
                      {hasApplied ? "Already applied" : "Apply with resume"}
                    </button>
                  </article>
                )
              })}
            </div>
          ) : (
            <div
              style={{
                minHeight: 260,
                border: "1px solid #D8DDE6",
                background: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: 30,
              }}
            >
              <div>
                <div
                  className="dot-grid"
                  style={{ width: 86, height: 42, margin: "0 auto 18px" }}
                />
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "Poppins, sans-serif",
                    fontSize: 20,
                    fontWeight: 400,
                    color: "#000F2E",
                  }}
                >
                  No roles match that search
                </h2>
                <p
                  style={{
                    margin: "7px 0 0",
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 13,
                    color: "#6B7280",
                  }}
                >
                  Try another title, team, or location.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {selectedJob && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedJob(null)
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(0,15,46,0.58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            role="dialog"
            className="dialog-enter"
            aria-modal="true"
            aria-labelledby="apply-dialog-title"
            style={{
              width: "100%",
              maxWidth: 510,
              background: "#fff",
              border: "1px solid #000F2E",
            }}
          >
            <header
              style={{
                padding: "18px 20px",
                borderBottom: "1px solid #E5E7EB",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 20,
              }}
            >
              <div>
                <BracketTag blue>[ SUBMIT APPLICATION ]</BracketTag>
                <h2
                  id="apply-dialog-title"
                  style={{
                    margin: "8px 0 0",
                    fontFamily: "Poppins, sans-serif",
                    fontSize: 22,
                    fontWeight: 400,
                    color: "#000F2E",
                  }}
                >
                  {selectedJob.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                aria-label="Close apply dialog"
                style={{
                  width: 34,
                  height: 34,
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#000F2E",
                  fontSize: 18,
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </header>
            <div style={{ padding: 20 }}>
              <p
                style={{
                  margin: "0 0 18px",
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 13,
                  lineHeight: 1.5,
                  color: "#6B7280",
                }}
              >
                Choose which parsed resume Match.Wise should attach to this
                application.
              </p>
              <div
                style={{
                  fontFamily: "'Courier New', monospace",
                  fontSize: 9,
                  letterSpacing: "0.08em",
                  color: "#6B7280",
                  marginBottom: 8,
                }}
              >
                [ SELECT RESUME ]
              </div>
              {[
                {
                  id: "primary",
                  name: "Marcus-Lee-Resume.pdf",
                  meta: "3 pages · Parsed · Updated Nov 04",
                },
                {
                  id: "technical",
                  name: "Marcus-Lee-Technical.pdf",
                  meta: "2 pages · Parsed · Updated Oct 18",
                },
              ].map((resume) => {
                const active = selectedResume === resume.id
                return (
                  <button
                    key={resume.id}
                    onClick={() => setSelectedResume(resume.id)}
                    style={{
                      width: "100%",
                      minHeight: 66,
                      padding: "12px 14px",
                      border: `1px solid ${active ? "#0043CA" : "#D8DDE6"}`,
                      borderBottom:
                        resume.id === "primary" ? "none" : undefined,
                      borderRadius: 0,
                      background: active ? "#EEF3FB" : "#fff",
                      color: "#000F2E",
                      textAlign: "left",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <span>
                      <span
                        style={{
                          display: "block",
                          fontFamily: "Inter, sans-serif",
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {resume.name}
                      </span>
                      <span
                        style={{
                          display: "block",
                          marginTop: 4,
                          fontFamily: "Instrument Sans, sans-serif",
                          fontSize: 10,
                          color: "#6B7280",
                        }}
                      >
                        {resume.meta}
                      </span>
                    </span>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        background: active ? "#0043CA" : "#fff",
                        border: `1px solid ${active ? "#0043CA" : "#9CA3AF"}`,
                      }}
                    />
                  </button>
                )
              })}
              <div
                style={{
                  marginTop: 18,
                  padding: "11px 13px",
                  background: "#F8FAFC",
                  borderLeft: "3px solid #0043CA",
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 11,
                  lineHeight: 1.45,
                  color: "#6B7280",
                }}
              >
                Your resume evidence supports matching, but a recruiter makes
                every shortlist and hiring decision.
              </div>
            </div>
            <footer
              style={{
                padding: "14px 20px",
                borderTop: "1px solid #E5E7EB",
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
              }}
            >
              <button
                onClick={() => setSelectedJob(null)}
                style={{
                  height: 38,
                  padding: "0 15px",
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#000F2E",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 11,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={submitApplication}
                style={{
                  height: 38,
                  padding: "0 16px",
                  border: 0,
                  borderRadius: 0,
                  background: "#0043CA",
                  color: "#fff",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Submit application
              </button>
            </footer>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 340,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </CandidateShell>
  )
}

const APPLICATION_STAGES = [
  "Submitted",
  "Parsed",
  "Assessed",
  "Recruiter review",
  "Shortlisted",
  "Interview",
  "Selected",
]

const CANDIDATE_APPLICATIONS = [
  {
    id: "vertex-platform",
    title: "Platform Engineer",
    company: "Vertex Labs",
    location: "Remote",
    applied: "Nov 02, 2026",
    status: "Interview",
    category: "interview",
    currentStep: 5,
    tone: "good" as const,
    next: "Technical interview · Nov 12 at 10:00 AM",
    history: [
      {
        label: "Interview scheduled",
        actor: "Nadia Perera · Recruiter",
        time: "Nov 08, 3:42 PM",
        reason: "Technical panel confirmed availability.",
      },
      {
        label: "Moved to interview",
        actor: "Nadia Perera · Recruiter",
        time: "Nov 07, 11:16 AM",
        reason: "Strong evidence across platform and Docker requirements.",
      },
      {
        label: "Application assessed",
        actor: "Match.Wise assessment",
        time: "Nov 03, 9:05 AM",
        reason: "Evidence score generated for recruiter review.",
      },
    ],
  },
  {
    id: "northstar-backend",
    title: "Backend Developer",
    company: "Northstar Systems",
    location: "Hybrid · Colombo",
    applied: "Nov 05, 2026",
    status: "Recruiter review",
    category: "progress",
    currentStep: 3,
    tone: "accent" as const,
    next: "Recruiter review in progress",
    history: [
      {
        label: "Moved to recruiter review",
        actor: "System",
        time: "Nov 06, 1:24 PM",
        reason: "AI assessment became available.",
      },
      {
        label: "Resume parsed",
        actor: "Match.Wise parser",
        time: "Nov 05, 4:18 PM",
        reason: "12 skills and 4 experience entries extracted.",
      },
    ],
  },
  {
    id: "orbit-python",
    title: "Python Developer",
    company: "Orbit Commerce",
    location: "Remote",
    applied: "Oct 28, 2026",
    status: "Shortlisted",
    category: "progress",
    currentStep: 4,
    tone: "good" as const,
    next: "Waiting for interview scheduling",
    history: [
      {
        label: "Shortlisted",
        actor: "Ayesha Fernando · Hiring Manager",
        time: "Nov 04, 2:08 PM",
        reason: "Relevant Python and API project evidence confirmed.",
      },
      {
        label: "Recruiter review completed",
        actor: "Malik Silva · Recruiter",
        time: "Nov 03, 10:31 AM",
        reason: "Resume evidence and qualifications reviewed.",
      },
    ],
  },
  {
    id: "harbor-software",
    title: "Software Engineer",
    company: "Harbor Tech",
    location: "On-site · Kandy",
    applied: "Oct 19, 2026",
    status: "Rejected",
    category: "decided",
    currentStep: 3,
    tone: "bad" as const,
    next: "Application closed",
    rejected: true,
    history: [
      {
        label: "Application closed",
        actor: "Dinuka Jay · Recruiter",
        time: "Oct 29, 5:12 PM",
        reason: "The role requires production Kubernetes evidence.",
      },
      {
        label: "Recruiter review completed",
        actor: "Dinuka Jay · Recruiter",
        time: "Oct 28, 2:47 PM",
        reason: "Application reviewed manually.",
      },
    ],
  },
]

function CandidateApplicationsPage({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: CandidateView) => void
}) {
  const [filter, setFilter] = useState("all")
  const [expanded, setExpanded] = useState(() => new Set(["vertex-platform"]))
  const [notice, setNotice] = useState("")

  const filteredApplications = CANDIDATE_APPLICATIONS.filter(
    (application) => filter === "all" || application.category === filter,
  )

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const toggleHistory = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filters = [
    ["all", "All", CANDIDATE_APPLICATIONS.length],
    [
      "progress",
      "In progress",
      CANDIDATE_APPLICATIONS.filter((item) => item.category === "progress")
        .length,
    ],
    [
      "interview",
      "Interviews",
      CANDIDATE_APPLICATIONS.filter((item) => item.category === "interview")
        .length,
    ],
    [
      "decided",
      "Decided",
      CANDIDATE_APPLICATIONS.filter((item) => item.category === "decided")
        .length,
    ],
  ] as const

  return (
    <CandidateShell
      activePage="applications"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <BracketTag blue>[ APPLICATION TRACKING ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                My applications
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Follow every application from submission to final decision.
              </p>
            </div>
            <button
              className="workspace-primary-action"
              onClick={() => onNavigate("candidateJobs")}
              style={{
                height: 40,
                padding: "0 16px",
                border: 0,
                borderRadius: 0,
                background: "#0043CA",
                color: "#fff",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Browse more jobs
            </button>
          </div>

          <div
            className="application-filter-tabs"
            style={{
              display: "flex",
              alignItems: "stretch",
              marginBottom: 16,
              border: "1px solid #D8DDE6",
              background: "#fff",
              overflowX: "auto",
            }}
          >
            {filters.map(([id, label, count]) => {
              const active = filter === id
              return (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  style={{
                    minWidth: 132,
                    height: 46,
                    padding: "0 15px",
                    border: 0,
                    borderRight: "1px solid #E5E7EB",
                    borderBottom: active
                      ? "3px solid #0043CA"
                      : "3px solid transparent",
                    background: active ? "#EEF3FB" : "#fff",
                    color: active ? "#0043CA" : "#6B7280",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 12,
                    fontWeight: active ? 600 : 400,
                    cursor: "pointer",
                  }}
                >
                  {label} <span style={{ opacity: 0.6 }}>({count})</span>
                </button>
              )
            })}
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            {filteredApplications.map((application) => {
              const isExpanded = expanded.has(application.id)
              return (
                <article
                  key={application.id}
                  className="application-card workspace-card"
                  style={{
                    border: "1px solid #D8DDE6",
                    background: "#fff",
                  }}
                >
                  <div style={{ padding: "20px 20px 0" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 18,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <h2
                            style={{
                              margin: 0,
                              fontFamily: "Poppins, sans-serif",
                              fontSize: 20,
                              fontWeight: 400,
                              color: "#000F2E",
                            }}
                          >
                            {application.title}
                          </h2>
                          <WorkspaceBadge tone={application.tone}>
                            {application.status}
                          </WorkspaceBadge>
                        </div>
                        <div
                          style={{
                            marginTop: 6,
                            fontFamily: "Instrument Sans, sans-serif",
                            fontSize: 12,
                            color: "#6B7280",
                          }}
                        >
                          {application.company} · {application.location} ·
                          Applied {application.applied}
                        </div>
                      </div>
                      <div
                        style={{
                          textAlign: "right",
                          fontFamily: "'Courier New', monospace",
                          fontSize: 9,
                          lineHeight: 1.5,
                          letterSpacing: "0.06em",
                          color: application.rejected ? "#B42318" : "#0043CA",
                        }}
                      >
                        [ NEXT ]
                        <br />
                        {application.next.toUpperCase()}
                      </div>
                    </div>

                    <div
                      className="application-progress"
                      style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${APPLICATION_STAGES.length}, minmax(72px, 1fr))`,
                        marginTop: 26,
                        paddingBottom: 20,
                        overflowX: "auto",
                      }}
                    >
                      {APPLICATION_STAGES.map((stage, index) => {
                        const complete = index <= application.currentStep
                        const current = index === application.currentStep
                        const rejectedFuture =
                          Boolean(application.rejected) &&
                          index > application.currentStep
                        return (
                          <div
                            key={stage}
                            style={{
                              position: "relative",
                              minWidth: 72,
                              paddingTop: 19,
                              paddingRight: 8,
                            }}
                          >
                            {index < APPLICATION_STAGES.length - 1 && (
                              <div
                                style={{
                                  position: "absolute",
                                  top: 5,
                                  left: 9,
                                  right: -1,
                                  height: 2,
                                  background:
                                    index < application.currentStep
                                      ? "#0043CA"
                                      : "#E5E7EB",
                                }}
                              />
                            )}
                            <div
                              style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: current ? 12 : 10,
                                height: current ? 12 : 10,
                                background: complete
                                  ? current && application.rejected
                                    ? "#B42318"
                                    : "#0043CA"
                                  : "#fff",
                                border: `2px solid ${
                                  complete
                                    ? current && application.rejected
                                      ? "#B42318"
                                      : "#0043CA"
                                    : "#C8CDD6"
                                }`,
                              }}
                            />
                            <span
                              style={{
                                fontFamily: "Inter, sans-serif",
                                fontSize: 9,
                                lineHeight: 1.35,
                                color: rejectedFuture
                                  ? "#B3BAC6"
                                  : current
                                    ? application.rejected
                                      ? "#B42318"
                                      : "#0043CA"
                                    : complete
                                      ? "#000F2E"
                                      : "#9CA3AF",
                                fontWeight: current ? 600 : 400,
                              }}
                            >
                              {application.rejected && current
                                ? "Rejected"
                                : stage}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <button
                    onClick={() => toggleHistory(application.id)}
                    aria-expanded={isExpanded}
                    style={{
                      width: "100%",
                      height: 42,
                      padding: "0 20px",
                      border: 0,
                      borderTop: "1px solid #E5E7EB",
                      borderRadius: 0,
                      background: isExpanded ? "#F8FAFC" : "#fff",
                      color: "#0043CA",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontFamily: "Inter, sans-serif",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Recent history
                    <span
                      style={{
                        transform: isExpanded ? "rotate(45deg)" : "rotate(0)",
                        transition: "transform 180ms ease",
                        fontSize: 17,
                        fontWeight: 400,
                      }}
                    >
                      +
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      className="history-reveal"
                      style={{ borderTop: "1px solid #E5E7EB" }}
                    >
                      {application.history.map((event, index) => (
                        <div
                          key={`${event.label}-${event.time}`}
                          style={{
                            padding: "14px 20px",
                            display: "grid",
                            gridTemplateColumns:
                              "18px minmax(150px, 0.7fr) 1.3fr auto",
                            gap: 12,
                            alignItems: "start",
                            borderBottom:
                              index < application.history.length - 1
                                ? "1px solid #F1F5F9"
                                : "none",
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              marginTop: 4,
                              background: index === 0 ? "#0043CA" : "#C8CDD6",
                            }}
                          />
                          <div>
                            <div
                              style={{
                                fontFamily: "Inter, sans-serif",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#000F2E",
                              }}
                            >
                              {event.label}
                            </div>
                            <div
                              style={{
                                marginTop: 3,
                                fontFamily: "Instrument Sans, sans-serif",
                                fontSize: 10,
                                color: "#9CA3AF",
                              }}
                            >
                              {event.actor}
                            </div>
                          </div>
                          <div
                            style={{
                              fontFamily: "Instrument Sans, sans-serif",
                              fontSize: 11,
                              lineHeight: 1.45,
                              color: "#6B7280",
                            }}
                          >
                            {event.reason}
                          </div>
                          <time
                            style={{
                              fontFamily: "'Courier New', monospace",
                              fontSize: 9,
                              color: "#9CA3AF",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {event.time}
                          </time>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </main>

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 340,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </CandidateShell>
  )
}

function CandidateResumePage({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: CandidateView) => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [fileError, setFileError] = useState("")
  const [resume, setResume] = useState({
    name: "Marcus-Lee-Resume.pdf",
    pages: 3,
    size: "1.8 MB",
    uploaded: "Nov 04, 2026",
    status: "Parsed",
  })
  const [skills, setSkills] = useState([
    "Python",
    "Django",
    "PostgreSQL",
    "Docker",
    "REST APIs",
    "FastAPI",
    "Git",
    "CI/CD",
    "SQL",
    "Unit testing",
    "Linux",
    "Agile",
  ])
  const [newSkill, setNewSkill] = useState("")
  const [skillError, setSkillError] = useState("")
  const [rawOpen, setRawOpen] = useState(false)
  const [notice, setNotice] = useState("")
  const [hasChanges, setHasChanges] = useState(false)

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const processFile = (file?: File) => {
    if (!file) return
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setFileError("Only PDF resumes are supported")
      return
    }
    setFileError("")
    setResume({
      name: file.name,
      pages: 0,
      size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
      uploaded: "Just now",
      status: "Parsing",
    })
    window.setTimeout(() => {
      setResume((current) => ({
        ...current,
        pages: 3,
        status: "Parsed",
      }))
      setNotice("Resume parsed successfully. Review the extracted skills.")
      window.setTimeout(() => setNotice(""), 3000)
    }, 900)
  }

  const addSkill = () => {
    const normalized = newSkill.trim()
    if (!normalized) {
      setSkillError("Enter a skill first")
      return
    }
    if (
      skills.some((skill) => skill.toLowerCase() === normalized.toLowerCase())
    ) {
      setSkillError("That skill is already listed")
      return
    }
    setSkills((current) => [...current, normalized])
    setNewSkill("")
    setSkillError("")
    setHasChanges(true)
  }

  const removeSkill = (skill: string) => {
    setSkills((current) => current.filter((item) => item !== skill))
    setHasChanges(true)
  }

  const saveCorrections = () => {
    setHasChanges(false)
    setNotice("Skill corrections saved to your candidate profile.")
    window.setTimeout(() => setNotice(""), 3000)
  }

  return (
    <CandidateShell
      activePage="resume"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <BracketTag blue>[ RESUME PROFILE ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                My resume
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Upload your PDF, verify extracted skills, and correct anything
                the parser missed.
              </p>
            </div>
            <WorkspaceBadge tone={resume.status === "Parsed" ? "good" : "warn"}>
              {resume.status}
            </WorkspaceBadge>
          </div>

          <div
            className="resume-top-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.2fr) minmax(300px, 0.8fr)",
              gap: 16,
              marginBottom: 16,
            }}
          >
            <WorkspaceCard
              title="Upload a resume"
              subtitle="PDF only · maximum file size 10 MB"
            >
              <div style={{ padding: 18 }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => processFile(event.target.files?.[0])}
                  style={{ display: "none" }}
                />
                <div
                  className="resume-dropzone"
                  onDragEnter={(event) => {
                    event.preventDefault()
                    setDragActive(true)
                  }}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragActive(true)
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault()
                    setDragActive(false)
                  }}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragActive(false)
                    processFile(event.dataTransfer.files?.[0])
                  }}
                  style={{
                    minHeight: 210,
                    border: `1px dashed ${
                      fileError ? "#DC2626" : dragActive ? "#0043CA" : "#9FB8E8"
                    }`,
                    background: dragActive ? "#EEF3FB" : "#F8FAFC",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    padding: 30,
                    transition:
                      "border-color 160ms ease, background-color 160ms ease",
                  }}
                >
                  <div>
                    <div
                      className="dot-grid"
                      style={{
                        width: 78,
                        height: 40,
                        margin: "0 auto 16px",
                      }}
                    />
                    <h2
                      style={{
                        margin: 0,
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 19,
                        fontWeight: 400,
                        color: "#000F2E",
                      }}
                    >
                      Drop your PDF here
                    </h2>
                    <p
                      style={{
                        margin: "7px 0 17px",
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 12,
                        color: "#6B7280",
                      }}
                    >
                      or choose a file from your device
                    </p>
                    <button
                      className="workspace-primary-action"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        height: 38,
                        padding: "0 15px",
                        border: 0,
                        borderRadius: 0,
                        background: "#0043CA",
                        color: "#fff",
                        fontFamily: "Inter, sans-serif",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Choose PDF
                    </button>
                  </div>
                </div>
                {fileError && (
                  <div
                    role="alert"
                    style={{
                      marginTop: 9,
                      color: "#DC2626",
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                    }}
                  >
                    [ {fileError.toUpperCase()} ]
                  </div>
                )}
              </div>
            </WorkspaceCard>

            <WorkspaceCard
              title="Current resume"
              subtitle="Used for matching and applications"
            >
              <div style={{ padding: 18 }}>
                <div
                  className="dot-grid"
                  style={{
                    minHeight: 116,
                    padding: 16,
                    border: "1px solid #D9E4F6",
                    backgroundColor: "#fff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontSize: 13,
                          lineHeight: 1.4,
                          fontWeight: 600,
                          color: "#000F2E",
                          wordBreak: "break-word",
                        }}
                      >
                        {resume.name}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontFamily: "Instrument Sans, sans-serif",
                          fontSize: 11,
                          color: "#6B7280",
                        }}
                      >
                        {resume.pages || "—"} pages · {resume.size}
                      </div>
                    </div>
                    <WorkspaceBadge
                      tone={resume.status === "Parsed" ? "good" : "warn"}
                    >
                      {resume.status}
                    </WorkspaceBadge>
                  </div>
                  <div
                    style={{
                      marginTop: 22,
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      letterSpacing: "0.07em",
                      color: "#6B7280",
                    }}
                  >
                    UPLOADED {resume.uploaded.toUpperCase()}
                  </div>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 1,
                    marginTop: 12,
                    background: "#E5E7EB",
                  }}
                >
                  <div style={{ padding: 12, background: "#fff" }}>
                    <div
                      style={{
                        fontFamily: "'Courier New', monospace",
                        fontSize: 8,
                        color: "#9CA3AF",
                      }}
                    >
                      EXTRACTED SKILLS
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 21,
                        fontWeight: 300,
                        color: "#0043CA",
                      }}
                    >
                      {skills.length}
                    </div>
                  </div>
                  <div style={{ padding: 12, background: "#fff" }}>
                    <div
                      style={{
                        fontFamily: "'Courier New', monospace",
                        fontSize: 8,
                        color: "#9CA3AF",
                      }}
                    >
                      PROFILE STATUS
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        fontFamily: "Inter, sans-serif",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#087A3E",
                      }}
                    >
                      Ready to apply
                    </div>
                  </div>
                </div>
              </div>
            </WorkspaceCard>
          </div>

          <WorkspaceCard
            title="Extracted skills"
            subtitle="Remove incorrect skills or add anything the parser missed"
            action={
              <button
                className="workspace-primary-action"
                disabled={!hasChanges}
                onClick={saveCorrections}
                style={{
                  height: 34,
                  padding: "0 13px",
                  border: hasChanges ? 0 : "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: hasChanges ? "#0043CA" : "#F8FAFC",
                  color: hasChanges ? "#fff" : "#9CA3AF",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  cursor: hasChanges ? "pointer" : "default",
                }}
              >
                Save corrections
              </button>
            }
          >
            <div style={{ padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 7,
                  marginBottom: 20,
                }}
              >
                {skills.map((skill) => (
                  <span
                    key={skill}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      minHeight: 30,
                      border: "1px solid #D9E4F6",
                      background: "#EEF3FB",
                      color: "#0043CA",
                      fontFamily: "Inter, sans-serif",
                      fontSize: 11,
                      fontWeight: 500,
                    }}
                  >
                    <span style={{ padding: "0 9px" }}>{skill}</span>
                    <button
                      onClick={() => removeSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      style={{
                        alignSelf: "stretch",
                        width: 28,
                        border: 0,
                        borderLeft: "1px solid #D9E4F6",
                        borderRadius: 0,
                        background: "transparent",
                        color: "#0043CA",
                        cursor: "pointer",
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div
                className="skill-add-row"
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  maxWidth: 560,
                }}
              >
                <input
                  value={newSkill}
                  onChange={(event) => {
                    setNewSkill(event.target.value)
                    setSkillError("")
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      addSkill()
                    }
                  }}
                  placeholder="Add a missing skill"
                  aria-label="Add a missing skill"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 42,
                    padding: "0 13px",
                    border: `1px solid ${skillError ? "#DC2626" : "#C8CDD6"}`,
                    borderRadius: 0,
                    outline: 0,
                    color: "#000F2E",
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 13,
                  }}
                />
                <button
                  onClick={addSkill}
                  style={{
                    width: 90,
                    border: 0,
                    borderRadius: 0,
                    background: "#0043CA",
                    color: "#fff",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Add skill
                </button>
              </div>
              {skillError && (
                <div
                  role="alert"
                  style={{
                    marginTop: 7,
                    color: "#DC2626",
                    fontFamily: "'Courier New', monospace",
                    fontSize: 9,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                  }}
                >
                  [ {skillError.toUpperCase()} ]
                </div>
              )}
            </div>
          </WorkspaceCard>

          <section
            className="workspace-card"
            style={{
              marginTop: 16,
              border: "1px solid #D8DDE6",
              background: "#fff",
            }}
          >
            <button
              onClick={() => setRawOpen((current) => !current)}
              aria-expanded={rawOpen}
              style={{
                width: "100%",
                minHeight: 64,
                padding: "0 18px",
                border: 0,
                borderRadius: 0,
                background: rawOpen ? "#F8FAFC" : "#fff",
                color: "#000F2E",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <span>
                <span
                  style={{
                    display: "block",
                    fontFamily: "Poppins, sans-serif",
                    fontSize: 16,
                    fontWeight: 400,
                  }}
                >
                  Raw extracted text
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: 3,
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 11,
                    color: "#6B7280",
                  }}
                >
                  Review the text used to generate your structured profile
                </span>
              </span>
              <span
                style={{
                  color: "#0043CA",
                  fontSize: 18,
                  transform: rawOpen ? "rotate(45deg)" : "rotate(0)",
                  transition: "transform 180ms ease",
                }}
              >
                +
              </span>
            </button>
            {rawOpen && (
              <div
                className="history-reveal"
                style={{
                  maxHeight: 320,
                  overflowY: "auto",
                  padding: 18,
                  borderTop: "1px solid #E5E7EB",
                  background: "#FCFDFE",
                }}
              >
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    fontFamily: "'Courier New', monospace",
                    fontSize: 11,
                    lineHeight: 1.7,
                    color: "#374151",
                  }}
                >
                  {`MARCUS LEE
Backend Engineer

SUMMARY
Backend engineer with four years of experience building Python APIs and data-intensive services.

EXPERIENCE
Senior Software Engineer — Built and deployed Django REST services backed by PostgreSQL. Containerized production workloads with Docker and maintained CI/CD pipelines.

PROJECTS
Designed a FastAPI service processing 1.8M monthly requests. Added unit and integration test coverage and Linux deployment automation.

SKILLS
Python, Django, PostgreSQL, Docker, REST APIs, FastAPI, Git, CI/CD, SQL, Unit testing, Linux, Agile.`}
                </pre>
              </div>
            )}
          </section>
        </div>
      </main>

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 360,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </CandidateShell>
  )
}

function RecruiterStatCard({
  label,
  value,
  hint,
  index,
}: {
  label: string
  value: string
  hint: string
  index: string
}) {
  return (
    <div
      className="workspace-card"
      style={{
        minHeight: 126,
        padding: 16,
        border: "1px solid #D8DDE6",
        background: "#fff",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            fontFamily: "'Courier New', monospace",
            fontSize: 8,
            letterSpacing: "0.08em",
            color: "#6B7280",
          }}
        >
          [ {label.toUpperCase()} ]
        </span>
        <span
          style={{
            fontFamily: "'Courier New', monospace",
            fontSize: 8,
            color: "#B3BAC6",
          }}
        >
          {index}
        </span>
      </div>
      <div>
        <div
          className="workspace-ai-status"
          style={{
            fontFamily: "Poppins, sans-serif",
            fontSize: 32,
            lineHeight: 1,
            fontWeight: 300,
            color: "#0043CA",
          }}
        >
          {value}
        </div>
        <div
          style={{
            marginTop: 7,
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 11,
            color: "#6B7280",
          }}
        >
          {hint}
        </div>
      </div>
    </div>
  )
}

function RecruiterShell({
  children,
  onSignOut,
  onUnavailable,
  activePage,
  onNavigate,
  pageLabel,
}: {
  children: React.ReactNode
  onSignOut: () => void
  onUnavailable: (label: string) => void
  activePage: "overview" | "jobs"
  onNavigate: (view: RecruiterView) => void
  pageLabel?: string
}) {
  const navItems = [
    ["01", "Overview", "overview"],
    ["02", "Jobs", "jobs"],
    ["03", "Applicants", "applicants"],
    ["04", "Talent search", "talent"],
    ["05", "Compare", "compare"],
    ["06", "Interviews", "interviews"],
    ["07", "Analytics", "analytics"],
  ] as const

  return (
    <div
      className="workspace-shell screen-enter"
      style={{ minHeight: "100vh" }}
    >
      <aside
        className="workspace-sidebar"
        style={{
          width: 236,
          position: "fixed",
          inset: "0 auto 0 0",
          background: "#fff",
          color: "#000F2E",
          display: "flex",
          flexDirection: "column",
          borderRight: "1px solid #D8DDE6",
          zIndex: 20,
        }}
      >
        <div
          style={{
            height: 64,
            padding: "0 22px",
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #D8DDE6",
            fontFamily: "Poppins, sans-serif",
            fontSize: 18,
            fontWeight: 500,
            color: "#0043CA",
          }}
        >
          Match.Wise
        </div>
        <div className="workspace-nav" style={{ padding: "22px 14px 12px" }}>
          <div
            style={{
              padding: "0 8px 14px",
              fontFamily: "'Courier New', monospace",
              fontSize: 9,
              letterSpacing: "0.1em",
              color: "#9CA3AF",
            }}
          >
            [ RECRUITER WORKSPACE ]
          </div>
          {navItems.map(([index, label, page]) => {
            const active = activePage === page
            return (
              <button
                key={label}
                className={`workspace-nav-button${active ? " active" : ""}`}
                onClick={() => {
                  if (page === "overview") onNavigate("recruiter")
                  else if (page === "jobs") onNavigate("recruiterJobs")
                  else onUnavailable(label)
                }}
                style={{
                  width: "100%",
                  height: 42,
                  padding: "0 12px",
                  border: 0,
                  borderRadius: 0,
                  background: active ? "#0043CA" : "transparent",
                  color: active ? "#fff" : "#374151",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: "Inter, sans-serif",
                  fontSize: 12,
                  fontWeight: active ? 600 : 400,
                  cursor: active ? "default" : "pointer",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 18,
                    fontFamily: "'Courier New', monospace",
                    fontSize: 8,
                    opacity: 0.55,
                  }}
                >
                  {index}
                </span>
                {label}
              </button>
            )
          })}
        </div>
        <div
          className="workspace-quick-actions"
          style={{
            margin: "2px 14px 14px",
            padding: "14px 10px",
            borderTop: "1px solid #E5E7EB",
            borderBottom: "1px solid #E5E7EB",
          }}
        >
          <div
            style={{
              marginBottom: 9,
              fontFamily: "'Courier New', monospace",
              fontSize: 8,
              letterSpacing: "0.08em",
              color: "#9CA3AF",
            }}
          >
            [ QUICK ACTIONS ]
          </div>
          <button
            onClick={() => onUnavailable("Job editor")}
            style={{
              width: "100%",
              height: 34,
              padding: "0 10px",
              border: "1px solid #D9E4F6",
              borderRadius: 0,
              background: "#EEF3FB",
              color: "#0043CA",
              textAlign: "left",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Create job
          </button>
          <button
            onClick={() => onUnavailable("Interview scheduler")}
            style={{
              width: "100%",
              height: 34,
              marginTop: 6,
              padding: "0 10px",
              border: "1px solid #C8CDD6",
              borderRadius: 0,
              background: "#fff",
              color: "#000F2E",
              textAlign: "left",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Schedule interview
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <div
          style={{
            padding: 18,
            borderTop: "1px solid #D8DDE6",
            backgroundImage:
              "radial-gradient(circle, #D1D5DB 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        >
          <WorkspaceBadge tone="good">AI pipeline active</WorkspaceBadge>
          <p
            style={{
              margin: "10px 0 0",
              fontFamily: "Instrument Sans, sans-serif",
              fontSize: 11,
              lineHeight: 1.45,
              color: "#6B7280",
            }}
          >
            Extraction and embeddings are healthy. Decisions remain human.
          </p>
        </div>
        <div
          className="workspace-sidebar-user"
          style={{
            padding: 14,
            borderTop: "1px solid #D8DDE6",
            display: "grid",
            gridTemplateColumns: "34px 1fr auto",
            gap: 9,
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "#D9E4F6",
              color: "#0043CA",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "Inter, sans-serif",
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            PS
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 11,
                fontWeight: 600,
                color: "#000F2E",
              }}
            >
              Priya Shah
            </div>
            <div
              style={{
                marginTop: 2,
                fontFamily: "Inter, sans-serif",
                fontSize: 9,
                color: "#9CA3AF",
              }}
            >
              Recruitment Lead
            </div>
          </div>
          <button
            className="danger-button"
            onClick={onSignOut}
            aria-label="Sign out"
            style={{
              width: 30,
              height: 30,
              border: "1px solid #C8CDD6",
              borderRadius: 0,
              background: "#fff",
              color: "#6B7280",
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            ↪
          </button>
        </div>
      </aside>

      <div className="workspace-content" style={{ marginLeft: 236 }}>
        <header
          style={{
            height: 64,
            padding: "0 28px",
            background: "#fff",
            borderBottom: "1px solid #D8DDE6",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: "'Courier New', monospace",
              fontSize: 10,
              letterSpacing: "0.08em",
              color: "#6B7280",
            }}
          >
            RECRUITER /{" "}
            {pageLabel ?? (activePage === "overview" ? "OVERVIEW" : "JOBS")}
          </div>
          <div
            className="workspace-top-actions"
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <button
              onClick={() => onUnavailable("Workspace search")}
              style={{
                height: 34,
                padding: "0 11px",
                border: "1px solid #C8CDD6",
                borderRadius: 0,
                background: "#fff",
                color: "#6B7280",
                fontFamily: "Inter, sans-serif",
                fontSize: 10,
                cursor: "pointer",
              }}
            >
              / Search
            </button>
            <span
              className="workspace-top-date"
              style={{
                fontFamily: "'Courier New', monospace",
                fontSize: 9,
                color: "#9CA3AF",
                letterSpacing: "0.05em",
              }}
            >
              NOV 09, 2026
            </span>
            <button
              onClick={() => onUnavailable("Notifications")}
              aria-label="Notifications"
              style={{
                width: 34,
                height: 34,
                border: "1px solid #C8CDD6",
                borderRadius: 0,
                background: "#fff",
                color: "#0043CA",
                position: "relative",
                cursor: "pointer",
              }}
            >
              ◇
              <span
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  width: 5,
                  height: 5,
                  background: "#0043CA",
                }}
              />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}

function RecruiterOverview({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: RecruiterView) => void
}) {
  const [notice, setNotice] = useState("")
  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the recruiter build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const applicants = [
    {
      rank: "01",
      name: "Maya Chen",
      role: "Backend Developer",
      score: 92,
      stage: "Recruiter review",
      skills: ["Python", "Django", "Docker"],
    },
    {
      rank: "02",
      name: "Arjun Mehta",
      role: "Platform Engineer",
      score: 89,
      stage: "Shortlisted",
      skills: ["Kubernetes", "Docker", "CI/CD"],
    },
    {
      rank: "03",
      name: "Nadia Okafor",
      role: "Backend Developer",
      score: 86,
      stage: "Interview",
      skills: ["Python", "FastAPI", "PostgreSQL"],
    },
    {
      rank: "04",
      name: "Liam Santos",
      role: "Data Engineer",
      score: 83,
      stage: "Assessed",
      skills: ["Python", "SQL", "ETL"],
    },
  ]
  const jobs = [
    ["Backend Developer", "Engineering", "24", "6 shortlisted"],
    ["Platform Engineer", "Infrastructure", "18", "4 shortlisted"],
    ["Data Engineer", "Data & Intelligence", "16", "3 shortlisted"],
    ["Product Designer", "Design", "11", "2 shortlisted"],
  ]
  const gaps = [
    ["Kubernetes", 68],
    ["System design", 54],
    ["AWS", 47],
    ["Automated testing", 39],
  ]

  return (
    <RecruiterShell
      activePage="overview"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <BracketTag blue>[ HIRING OVERVIEW ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                Good morning, Priya.
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Your pipeline, strongest applicants, and decisions requiring
                attention.
              </p>
            </div>
            <button
              className="workspace-primary-action"
              onClick={() => showUnavailable("Job editor")}
              style={{
                height: 40,
                padding: "0 16px",
                border: 0,
                borderRadius: 0,
                background: "#0043CA",
                color: "#fff",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Create new job
            </button>
          </div>

          <div
            className="recruiter-stats"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <RecruiterStatCard
              index="01"
              label="Active jobs"
              value="08"
              hint="2 close this month"
            />
            <RecruiterStatCard
              index="02"
              label="Applications"
              value="146"
              hint="+18 this week"
            />
            <RecruiterStatCard
              index="03"
              label="Shortlisted"
              value="27"
              hint="18.5% of applicants"
            />
            <RecruiterStatCard
              index="04"
              label="Pending reviews"
              value="19"
              hint="6 need attention"
            />
            <RecruiterStatCard
              index="05"
              label="Interviews"
              value="12"
              hint="Scheduled this week"
            />
          </div>

          <div
            className="recruiter-overview-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.55fr) minmax(300px, 0.75fr)",
              gap: 18,
              marginBottom: 18,
            }}
          >
            <WorkspaceCard
              title="Top ranked applicants"
              subtitle="Across all active jobs · evidence score"
              action={
                <button
                  onClick={() => showUnavailable("Applicants")}
                  style={{
                    border: 0,
                    padding: 0,
                    background: "transparent",
                    color: "#0043CA",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  View ranked list
                </button>
              }
            >
              {applicants.map((applicant, index) => (
                <div
                  key={applicant.name}
                  style={{
                    minHeight: 84,
                    padding: "14px 18px",
                    display: "grid",
                    gridTemplateColumns: "28px minmax(150px, 0.8fr) 1fr 58px",
                    alignItems: "center",
                    gap: 12,
                    borderBottom:
                      index < applicants.length - 1
                        ? "1px solid #E5E7EB"
                        : "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      color: "#9CA3AF",
                    }}
                  >
                    {applicant.rank}
                  </span>
                  <div>
                    <div
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 12,
                        fontWeight: 600,
                        color: "#000F2E",
                      }}
                    >
                      {applicant.name}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 10,
                        color: "#6B7280",
                      }}
                    >
                      {applicant.role}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        display: "flex",
                        gap: 4,
                        flexWrap: "wrap",
                        marginBottom: 6,
                      }}
                    >
                      {applicant.skills.map((skill) => (
                        <WorkspaceBadge key={skill}>{skill}</WorkspaceBadge>
                      ))}
                    </div>
                    <WorkspaceBadge
                      tone={
                        applicant.stage === "Interview" ||
                        applicant.stage === "Shortlisted"
                          ? "good"
                          : "accent"
                      }
                    >
                      {applicant.stage}
                    </WorkspaceBadge>
                  </div>
                  <div
                    style={{
                      textAlign: "right",
                      fontFamily: "Poppins, sans-serif",
                      fontSize: 23,
                      fontWeight: 300,
                      color: "#0043CA",
                    }}
                  >
                    {applicant.score}
                  </div>
                </div>
              ))}
            </WorkspaceCard>

            <WorkspaceCard
              title="Common skill gaps"
              subtitle="Missing evidence across active roles"
            >
              <div style={{ padding: "5px 18px" }}>
                {gaps.map(([skill, percentage], index) => (
                  <div
                    key={skill}
                    style={{
                      padding: "14px 0",
                      borderBottom:
                        index < gaps.length - 1 ? "1px solid #E5E7EB" : "none",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 7,
                        fontFamily: "Inter, sans-serif",
                        fontSize: 11,
                        color: "#000F2E",
                      }}
                    >
                      <span>{skill}</span>
                      <span style={{ color: "#6B7280" }}>
                        {percentage}% missing
                      </span>
                    </div>
                    <div style={{ height: 5, background: "#E5E7EB" }}>
                      <div
                        style={{
                          width: `${percentage}%`,
                          height: "100%",
                          background: "#0043CA",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </WorkspaceCard>
          </div>

          <WorkspaceCard
            title="Open jobs"
            subtitle="Applicant volume and shortlist progress"
            action={<WorkspaceBadge tone="accent">8 active</WorkspaceBadge>}
          >
            <div className="recruiter-jobs-table">
              <div
                style={{
                  minHeight: 36,
                  padding: "0 18px",
                  background: "#F8FAFC",
                  display: "grid",
                  gridTemplateColumns: "1.2fr 1fr 110px 120px",
                  alignItems: "center",
                  fontFamily: "'Courier New', monospace",
                  fontSize: 8,
                  letterSpacing: "0.07em",
                  color: "#6B7280",
                }}
              >
                <span>ROLE</span>
                <span>DEPARTMENT</span>
                <span>APPLICANTS</span>
                <span>PIPELINE</span>
              </div>
              {jobs.map(([role, department, count, shortlist], index) => (
                <button
                  key={role}
                  onClick={() => onNavigate("recruiterJobDetail")}
                  style={{
                    width: "100%",
                    minHeight: 58,
                    padding: "0 18px",
                    border: 0,
                    borderTop: "1px solid #E5E7EB",
                    borderRadius: 0,
                    background: "#fff",
                    color: "#000F2E",
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1fr 110px 120px",
                    alignItems: "center",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {role}
                  </span>
                  <span
                    style={{
                      fontFamily: "Instrument Sans, sans-serif",
                      fontSize: 11,
                      color: "#6B7280",
                    }}
                  >
                    {department}
                  </span>
                  <span
                    style={{
                      fontFamily: "Poppins, sans-serif",
                      fontSize: 17,
                      fontWeight: 300,
                      color: "#0043CA",
                    }}
                  >
                    {count}
                  </span>
                  <span>
                    <WorkspaceBadge tone={index === 0 ? "warn" : "neutral"}>
                      {shortlist}
                    </WorkspaceBadge>
                  </span>
                </button>
              ))}
            </div>
          </WorkspaceCard>
        </div>
      </main>

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 340,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </RecruiterShell>
  )
}

const RECRUITER_JOBS = [
  {
    id: "backend-developer",
    role: "Backend Developer",
    department: "Engineering",
    location: "Hybrid · Colombo",
    compensation: "LKR 350K–500K",
    applicants: 24,
    shortlisted: 6,
    status: "open" as const,
    updated: "Nov 08",
    updatedISO: "2026-11-08",
  },
  {
    id: "platform-engineer",
    role: "Platform Engineer",
    department: "Infrastructure",
    location: "Remote",
    compensation: "LKR 400K–580K",
    applicants: 18,
    shortlisted: 4,
    status: "open" as const,
    updated: "Nov 07",
    updatedISO: "2026-11-07",
  },
  {
    id: "data-engineer",
    role: "Data Engineer",
    department: "Data & Intelligence",
    location: "Hybrid · Colombo",
    compensation: "LKR 380K–540K",
    applicants: 16,
    shortlisted: 3,
    status: "open" as const,
    updated: "Nov 06",
    updatedISO: "2026-11-06",
  },
  {
    id: "product-designer",
    role: "Product Designer",
    department: "Design",
    location: "On-site · Colombo",
    compensation: "LKR 280K–420K",
    applicants: 11,
    shortlisted: 2,
    status: "open" as const,
    updated: "Nov 05",
    updatedISO: "2026-11-05",
  },
  {
    id: "qa-engineer",
    role: "QA Automation Engineer",
    department: "Quality",
    location: "Hybrid · Kandy",
    compensation: "LKR 260K–390K",
    applicants: 29,
    shortlisted: 5,
    status: "closed" as const,
    updated: "Oct 31",
    updatedISO: "2026-10-31",
  },
  {
    id: "frontend-engineer",
    role: "Frontend Engineer",
    department: "Engineering",
    location: "Remote",
    compensation: "LKR 320K–470K",
    applicants: 37,
    shortlisted: 7,
    status: "closed" as const,
    updated: "Oct 28",
    updatedISO: "2026-10-28",
  },
]

function RecruiterJobsPage({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: RecruiterView) => void
}) {
  const [jobs, setJobs] = useState(RECRUITER_JOBS)
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [updatedSince, setUpdatedSince] = useState("")
  const [pendingJob, setPendingJob] =
    useState<typeof RECRUITER_JOBS[number] | null>(null)
  const [notice, setNotice] = useState("")

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the recruiter build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const filteredJobs = jobs.filter((job) => {
    const matchesQuery = `${job.role} ${job.department} ${job.location}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
    const matchesStatus = statusFilter === "all" || job.status === statusFilter
    const matchesDate = !updatedSince || job.updatedISO >= updatedSince
    return matchesQuery && matchesStatus && matchesDate
  })

  const confirmStatusChange = () => {
    if (!pendingJob) return
    const nextStatus = pendingJob.status === "open" ? "closed" : "open"
    setJobs((current) =>
      current.map((job) =>
        job.id === pendingJob.id
          ? {
              ...job,
              status: nextStatus,
              updated: "Just now",
              updatedISO: "2026-11-09",
            }
          : job,
      ),
    )
    setNotice(
      `${pendingJob.role} was ${
        nextStatus === "open" ? "reopened" : "closed"
      }.`,
    )
    setPendingJob(null)
    window.setTimeout(() => setNotice(""), 3000)
  }

  const openCount = jobs.filter((job) => job.status === "open").length
  const closedCount = jobs.length - openCount

  return (
    <RecruiterShell
      activePage="jobs"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "34px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div
            className="workspace-page-header"
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 24,
              marginBottom: 24,
            }}
          >
            <div>
              <BracketTag blue>[ JOB REQUISITIONS ]</BracketTag>
              <h1
                style={{
                  margin: "10px 0 6px",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: "clamp(30px, 4vw, 44px)",
                  lineHeight: 1.1,
                  fontWeight: 300,
                  letterSpacing: -0.8,
                  color: "#000F2E",
                }}
              >
                Jobs
              </h1>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  color: "#6B7280",
                }}
              >
                Manage every open and closed role from one hiring workspace.
              </p>
            </div>
            <button
              className="workspace-primary-action"
              onClick={() => showUnavailable("Job editor")}
              style={{
                height: 40,
                padding: "0 16px",
                border: 0,
                borderRadius: 0,
                background: "#0043CA",
                color: "#fff",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Create new job
            </button>
          </div>

          <div
            className="jobs-toolbar"
            style={{
              minHeight: 66,
              marginBottom: 14,
              padding: 12,
              border: "1px solid #D8DDE6",
              background: "#fff",
              display: "grid",
              gridTemplateColumns: "minmax(220px, 1fr) 190px 190px auto",
              gap: 10,
              alignItems: "center",
            }}
          >
            <div
              className="job-search-control"
              style={{
                height: 40,
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "0 12px",
                border: "1px solid #C8CDD6",
              }}
            >
              <span
                style={{
                  color: "#0043CA",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: 18,
                }}
              >
                /
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search role, department, or location"
                aria-label="Search jobs"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 0,
                  outline: 0,
                  color: "#000F2E",
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 12,
                }}
              />
            </div>
            <WorkspaceSelect
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filter jobs by status"
              options={[
                { value: "all", label: "All statuses" },
                { value: "open", label: "Open jobs" },
                { value: "closed", label: "Closed jobs" },
              ]}
            />
            <WorkspaceDateInput
              value={updatedSince}
              onChange={setUpdatedSince}
              ariaLabel="Show jobs updated since"
            />
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 6,
                whiteSpace: "nowrap",
              }}
            >
              <WorkspaceBadge tone="good">{openCount} open</WorkspaceBadge>
              <WorkspaceBadge>{closedCount} closed</WorkspaceBadge>
            </div>
          </div>

          <section
            className="workspace-card"
            style={{ border: "1px solid #D8DDE6", background: "#fff" }}
          >
            <div
              className="jobs-management-table"
              style={{ overflowX: "auto" }}
            >
              <div style={{ minWidth: 1060 }}>
                <div
                  style={{
                    minHeight: 40,
                    padding: "0 16px",
                    display: "grid",
                    gridTemplateColumns:
                      "1.2fr 1fr 1fr 90px 90px 86px 80px 150px",
                    gap: 12,
                    alignItems: "center",
                    background: "#F8FAFC",
                    borderBottom: "1px solid #D8DDE6",
                    fontFamily: "'Courier New', monospace",
                    fontSize: 8,
                    letterSpacing: "0.07em",
                    color: "#6B7280",
                  }}
                >
                  <span>ROLE</span>
                  <span>LOCATION</span>
                  <span>COMPENSATION</span>
                  <span>APPLICANTS</span>
                  <span>SHORTLISTED</span>
                  <span>STATUS</span>
                  <span>UPDATED</span>
                  <span>ACTIONS</span>
                </div>

                {filteredJobs.map((job, index) => (
                  <div
                    key={job.id}
                    style={{
                      minHeight: 68,
                      padding: "0 16px",
                      display: "grid",
                      gridTemplateColumns:
                        "1.2fr 1fr 1fr 90px 90px 86px 80px 150px",
                      gap: 12,
                      alignItems: "center",
                      borderBottom:
                        index < filteredJobs.length - 1
                          ? "1px solid #E5E7EB"
                          : "none",
                      opacity: job.status === "closed" ? 0.72 : 1,
                    }}
                  >
                    <div>
                      <button
                        onClick={() => onNavigate("recruiterJobDetail")}
                        style={{
                          border: 0,
                          padding: 0,
                          background: "transparent",
                          color: "#000F2E",
                          fontFamily: "Inter, sans-serif",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {job.role}
                      </button>
                      <div
                        style={{
                          marginTop: 4,
                          fontFamily: "Instrument Sans, sans-serif",
                          fontSize: 10,
                          color: "#9CA3AF",
                        }}
                      >
                        {job.department}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 11,
                        color: "#6B7280",
                      }}
                    >
                      {job.location}
                    </span>
                    <span
                      style={{
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 11,
                        color: "#6B7280",
                      }}
                    >
                      {job.compensation}
                    </span>
                    <span
                      style={{
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 17,
                        fontWeight: 300,
                        color: "#0043CA",
                      }}
                    >
                      {job.applicants}
                    </span>
                    <span
                      style={{
                        fontFamily: "Poppins, sans-serif",
                        fontSize: 17,
                        fontWeight: 300,
                        color: "#000F2E",
                      }}
                    >
                      {job.shortlisted}
                    </span>
                    <WorkspaceBadge
                      tone={job.status === "open" ? "good" : "neutral"}
                    >
                      {job.status}
                    </WorkspaceBadge>
                    <span
                      style={{
                        fontFamily: "'Courier New', monospace",
                        fontSize: 9,
                        color: "#9CA3AF",
                      }}
                    >
                      {job.updated}
                    </span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        onClick={() => showUnavailable("Job editor")}
                        style={{
                          height: 30,
                          padding: "0 9px",
                          border: "1px solid #C8CDD6",
                          borderRadius: 0,
                          background: "#fff",
                          color: "#000F2E",
                          fontFamily: "Inter, sans-serif",
                          fontSize: 9,
                          cursor: "pointer",
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className={
                          job.status === "open" ? "danger-button" : undefined
                        }
                        onClick={() => setPendingJob(job)}
                        style={{
                          height: 30,
                          padding: "0 9px",
                          border: `1px solid ${
                            job.status === "open" ? "#F0B4B4" : "#9FB8E8"
                          }`,
                          borderRadius: 0,
                          background: "#fff",
                          color: job.status === "open" ? "#B42318" : "#0043CA",
                          fontFamily: "Inter, sans-serif",
                          fontSize: 9,
                          cursor: "pointer",
                        }}
                      >
                        {job.status === "open" ? "Close" : "Reopen"}
                      </button>
                    </div>
                  </div>
                ))}

                {!filteredJobs.length && (
                  <div
                    style={{
                      minHeight: 220,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                      padding: 30,
                    }}
                  >
                    <div>
                      <div
                        className="dot-grid"
                        style={{ width: 82, height: 38, margin: "0 auto 16px" }}
                      />
                      <h2
                        style={{
                          margin: 0,
                          fontFamily: "Poppins, sans-serif",
                          fontSize: 18,
                          fontWeight: 400,
                          color: "#000F2E",
                        }}
                      >
                        No jobs match these filters
                      </h2>
                      <button
                        onClick={() => {
                          setQuery("")
                          setStatusFilter("all")
                          setUpdatedSince("")
                        }}
                        style={{
                          marginTop: 12,
                          border: 0,
                          background: "transparent",
                          color: "#0043CA",
                          fontFamily: "Inter, sans-serif",
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {pendingJob && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPendingJob(null)
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            padding: 24,
            background: "rgba(0,15,46,0.58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-status-dialog"
            className="dialog-enter"
            style={{
              width: "100%",
              maxWidth: 460,
              border: "1px solid #000F2E",
              background: "#fff",
            }}
          >
            <header
              style={{
                padding: "18px 20px",
                borderBottom: "1px solid #E5E7EB",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 18,
              }}
            >
              <div>
                <BracketTag blue>
                  [ {pendingJob.status === "open" ? "CLOSE JOB" : "REOPEN JOB"}{" "}
                  ]
                </BracketTag>
                <h2
                  id="job-status-dialog"
                  style={{
                    margin: "8px 0 0",
                    fontFamily: "Poppins, sans-serif",
                    fontSize: 22,
                    fontWeight: 400,
                    color: "#000F2E",
                  }}
                >
                  {pendingJob.role}
                </h2>
              </div>
              <button
                onClick={() => setPendingJob(null)}
                aria-label="Close dialog"
                style={{
                  width: 34,
                  height: 34,
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#000F2E",
                  fontSize: 18,
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </header>
            <div style={{ padding: 20 }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "#374151",
                }}
              >
                {pendingJob.status === "open"
                  ? "Closing this job removes it from candidate search and prevents new applications. Existing applications remain available."
                  : "Reopening this job makes it visible to candidates and allows new applications again."}
              </p>
            </div>
            <footer
              style={{
                padding: "14px 20px",
                borderTop: "1px solid #E5E7EB",
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
              }}
            >
              <button
                onClick={() => setPendingJob(null)}
                style={{
                  height: 38,
                  padding: "0 15px",
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#000F2E",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 11,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                className={
                  pendingJob.status === "open" ? "danger-button" : undefined
                }
                onClick={confirmStatusChange}
                style={{
                  height: 38,
                  padding: "0 15px",
                  border: 0,
                  borderRadius: 0,
                  background:
                    pendingJob.status === "open" ? "#B42318" : "#0043CA",
                  color: "#fff",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {pendingJob.status === "open" ? "Close job" : "Reopen job"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 340,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </RecruiterShell>
  )
}

function RecruiterJobDetailPage({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void
  onNavigate: (view: RecruiterView) => void
}) {
  const [status, setStatus] = useState<"open" | "closed">("open")
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [notice, setNotice] = useState("")

  const showUnavailable = (label: string) => {
    setNotice(`${label} is next in the recruiter build sequence.`)
    window.setTimeout(() => setNotice(""), 2600)
  }

  const requirements = [
    {
      label: "Python backend development",
      kind: "Skill",
      importance: "Required",
      years: "3+ years",
      hint: "Production Python services or APIs",
    },
    {
      label: "Django or equivalent framework",
      kind: "Skill",
      importance: "Required",
      years: "2+ years",
      hint: "Django, Flask, or FastAPI evidence",
    },
    {
      label: "PostgreSQL",
      kind: "Skill",
      importance: "Required",
      years: "2+ years",
      hint: "Schema design and query optimization",
    },
    {
      label: "Docker",
      kind: "Skill",
      importance: "Required",
      years: "1+ year",
      hint: "Containerized development or deployment",
    },
    {
      label: "Cloud deployment",
      kind: "Experience",
      importance: "Preferred",
      years: "1+ year",
      hint: "AWS, GCP, or Azure production work",
    },
  ]

  const applicants = [
    {
      rank: "01",
      name: "Maya Chen",
      score: 92,
      stage: "Recruiter review",
      skills: ["Python", "Django", "PostgreSQL", "Docker"],
    },
    {
      rank: "02",
      name: "Arjun Mehta",
      score: 87,
      stage: "Shortlisted",
      skills: ["Python", "PostgreSQL", "Docker"],
    },
    {
      rank: "03",
      name: "Nadia Okafor",
      score: 81,
      stage: "Assessed",
      skills: ["Python", "FastAPI", "Docker"],
    },
    {
      rank: "04",
      name: "Liam Santos",
      score: 74,
      stage: "Recruiter review",
      skills: ["Python", "SQL", "REST APIs"],
    },
    {
      rank: "05",
      name: "Sofia Rahman",
      score: 71,
      stage: "Parsed",
      skills: ["Django", "PostgreSQL", "Git"],
    },
  ]

  const toggleStatus = () => {
    const nextStatus = status === "open" ? "closed" : "open"
    setStatus(nextStatus)
    setConfirmOpen(false)
    setNotice(
      `Backend Developer was ${nextStatus === "open" ? "reopened" : "closed"}.`,
    )
    window.setTimeout(() => setNotice(""), 3000)
  }

  return (
    <RecruiterShell
      activePage="jobs"
      pageLabel="JOB DETAIL"
      onSignOut={onSignOut}
      onUnavailable={showUnavailable}
      onNavigate={onNavigate}
    >
      <main
        style={{
          minHeight: "calc(100vh - 64px)",
          padding: "30px 28px 64px",
          background: "#F8FAFC",
        }}
      >
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <button
            onClick={() => onNavigate("recruiterJobs")}
            style={{
              marginBottom: 18,
              padding: 0,
              border: 0,
              background: "transparent",
              color: "#0043CA",
              fontFamily: "Inter, sans-serif",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            ← Back to jobs
          </button>

          <section
            className="workspace-card"
            style={{
              marginBottom: 16,
              border: "1px solid #D8DDE6",
              background: "#fff",
            }}
          >
            <div
              className="job-detail-hero"
              style={{
                padding: 22,
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 24,
                borderBottom: "1px solid #E5E7EB",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    flexWrap: "wrap",
                    marginBottom: 11,
                  }}
                >
                  <WorkspaceBadge tone="accent">Engineering</WorkspaceBadge>
                  <WorkspaceBadge tone={status === "open" ? "good" : "neutral"}>
                    {status}
                  </WorkspaceBadge>
                  <WorkspaceBadge>Full-time</WorkspaceBadge>
                </div>
                <h1
                  style={{
                    margin: 0,
                    fontFamily: "Poppins, sans-serif",
                    fontSize: "clamp(30px, 4vw, 44px)",
                    lineHeight: 1.1,
                    fontWeight: 300,
                    letterSpacing: -0.8,
                    color: "#000F2E",
                  }}
                >
                  Backend Developer
                </h1>
                <p
                  style={{
                    margin: "10px 0 0",
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 13,
                    color: "#6B7280",
                  }}
                >
                  Hybrid · Colombo · LKR 350K–500K per month
                </p>
              </div>
              <div
                className="job-detail-actions"
                style={{ display: "flex", gap: 7, flexWrap: "wrap" }}
              >
                <button
                  onClick={() => showUnavailable("Job editor")}
                  style={{
                    height: 38,
                    padding: "0 14px",
                    border: "1px solid #C8CDD6",
                    borderRadius: 0,
                    background: "#fff",
                    color: "#000F2E",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Edit job
                </button>
                <button
                  onClick={() => showUnavailable("Applicants")}
                  style={{
                    height: 38,
                    padding: "0 14px",
                    border: 0,
                    borderRadius: 0,
                    background: "#0043CA",
                    color: "#fff",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  View all applicants
                </button>
                <button
                  className={status === "open" ? "danger-button" : undefined}
                  onClick={() => setConfirmOpen(true)}
                  style={{
                    height: 38,
                    padding: "0 14px",
                    border: `1px solid ${
                      status === "open" ? "#F0B4B4" : "#9FB8E8"
                    }`,
                    borderRadius: 0,
                    background: "#fff",
                    color: status === "open" ? "#B42318" : "#0043CA",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {status === "open" ? "Close job" : "Reopen job"}
                </button>
              </div>
            </div>
            <div
              className="job-detail-metrics"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
              }}
            >
              {[
                ["APPLICANTS", "24", "All submissions"],
                ["SHORTLISTED", "06", "25% of applicants"],
                ["PENDING REVIEW", "08", "Need recruiter action"],
                ["INTERVIEWS", "03", "Scheduled this week"],
              ].map(([label, value, hint], index) => (
                <div
                  key={label}
                  style={{
                    padding: "16px 20px",
                    borderRight: index < 3 ? "1px solid #E5E7EB" : "none",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 8,
                      letterSpacing: "0.07em",
                      color: "#6B7280",
                    }}
                  >
                    [ {label} ]
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontFamily: "Poppins, sans-serif",
                      fontSize: 28,
                      lineHeight: 1,
                      fontWeight: 300,
                      color: "#0043CA",
                    }}
                  >
                    {value}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: "Instrument Sans, sans-serif",
                      fontSize: 10,
                      color: "#9CA3AF",
                    }}
                  >
                    {hint}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div
            className="job-detail-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.1fr) minmax(360px, 0.9fr)",
              gap: 16,
              marginBottom: 16,
            }}
          >
            <WorkspaceCard
              title="Job description"
              subtitle="Published Nov 01, 2026"
            >
              <div style={{ padding: 20 }}>
                <p
                  style={{
                    margin: 0,
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 14,
                    lineHeight: 1.75,
                    color: "#374151",
                  }}
                >
                  We are looking for a Backend Developer to build and maintain
                  reliable services for our financial platform. You will design
                  APIs, improve database performance, contribute to deployment
                  automation, and work closely with product and frontend teams.
                </p>
                <p
                  style={{
                    margin: "14px 0 0",
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 14,
                    lineHeight: 1.75,
                    color: "#374151",
                  }}
                >
                  The ideal candidate has strong production Python experience,
                  understands relational data modeling, and can explain the
                  engineering decisions behind their work.
                </p>
              </div>
            </WorkspaceCard>

            <WorkspaceCard
              title="Role details"
              subtitle="Candidate-facing information"
            >
              <div style={{ padding: "5px 18px" }}>
                {[
                  ["Department", "Engineering"],
                  ["Location", "Hybrid · Colombo"],
                  ["Employment", "Full-time"],
                  ["Salary", "LKR 350K–500K / month"],
                  ["Hiring manager", "Ayesha Fernando"],
                  ["Updated", "Nov 08, 2026"],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    style={{
                      minHeight: 48,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      borderBottom: index < 5 ? "1px solid #E5E7EB" : "none",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'Courier New', monospace",
                        fontSize: 8,
                        letterSpacing: "0.06em",
                        color: "#9CA3AF",
                        textTransform: "uppercase",
                      }}
                    >
                      {label}
                    </span>
                    <span
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 11,
                        fontWeight: 500,
                        color: "#000F2E",
                        textAlign: "right",
                      }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </WorkspaceCard>
          </div>

          <WorkspaceCard
            title="Requirements"
            subtitle="Evidence used in candidate matching"
            action={
              <WorkspaceBadge tone="accent">
                4 required · 1 preferred
              </WorkspaceBadge>
            }
          >
            <div className="requirements-table" style={{ overflowX: "auto" }}>
              <div style={{ minWidth: 820 }}>
                <div
                  style={{
                    minHeight: 36,
                    padding: "0 18px",
                    display: "grid",
                    gridTemplateColumns: "1.2fr 90px 100px 90px 1.2fr",
                    gap: 12,
                    alignItems: "center",
                    background: "#F8FAFC",
                    borderBottom: "1px solid #E5E7EB",
                    fontFamily: "'Courier New', monospace",
                    fontSize: 8,
                    letterSpacing: "0.06em",
                    color: "#6B7280",
                  }}
                >
                  <span>REQUIREMENT</span>
                  <span>KIND</span>
                  <span>IMPORTANCE</span>
                  <span>MINIMUM</span>
                  <span>EVIDENCE HINT</span>
                </div>
                {requirements.map((requirement, index) => (
                  <div
                    key={requirement.label}
                    style={{
                      minHeight: 60,
                      padding: "0 18px",
                      display: "grid",
                      gridTemplateColumns: "1.2fr 90px 100px 90px 1.2fr",
                      gap: 12,
                      alignItems: "center",
                      borderBottom:
                        index < requirements.length - 1
                          ? "1px solid #E5E7EB"
                          : "none",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#000F2E",
                      }}
                    >
                      {requirement.label}
                    </span>
                    <WorkspaceBadge>{requirement.kind}</WorkspaceBadge>
                    <WorkspaceBadge
                      tone={
                        requirement.importance === "Required"
                          ? "accent"
                          : "neutral"
                      }
                    >
                      {requirement.importance}
                    </WorkspaceBadge>
                    <span
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: 10,
                        color: "#6B7280",
                      }}
                    >
                      {requirement.years}
                    </span>
                    <span
                      style={{
                        fontFamily: "Instrument Sans, sans-serif",
                        fontSize: 10,
                        color: "#6B7280",
                      }}
                    >
                      {requirement.hint}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </WorkspaceCard>

          <div style={{ marginTop: 16 }}>
            <WorkspaceCard
              title="Top ranked applicants"
              subtitle="Highest evidence scores for this role"
              action={
                <button
                  onClick={() => showUnavailable("Applicants")}
                  style={{
                    border: 0,
                    padding: 0,
                    background: "transparent",
                    color: "#0043CA",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  See all 24
                </button>
              }
            >
              {applicants.map((applicant, index) => (
                <button
                  key={applicant.name}
                  onClick={() => showUnavailable("Application detail")}
                  style={{
                    width: "100%",
                    minHeight: 72,
                    padding: "12px 18px",
                    border: 0,
                    borderBottom:
                      index < applicants.length - 1
                        ? "1px solid #E5E7EB"
                        : "none",
                    borderRadius: 0,
                    background: "#fff",
                    color: "#000F2E",
                    display: "grid",
                    gridTemplateColumns:
                      "34px minmax(150px, 0.7fr) 1.3fr 120px 58px",
                    gap: 12,
                    alignItems: "center",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      color: "#9CA3AF",
                    }}
                  >
                    {applicant.rank}
                  </span>
                  <span
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {applicant.name}
                  </span>
                  <span style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {applicant.skills.map((skill) => (
                      <WorkspaceBadge key={skill}>{skill}</WorkspaceBadge>
                    ))}
                  </span>
                  <WorkspaceBadge
                    tone={applicant.stage === "Shortlisted" ? "good" : "accent"}
                  >
                    {applicant.stage}
                  </WorkspaceBadge>
                  <span
                    style={{
                      textAlign: "right",
                      fontFamily: "Poppins, sans-serif",
                      fontSize: 22,
                      fontWeight: 300,
                      color: "#0043CA",
                    }}
                  >
                    {applicant.score}
                  </span>
                </button>
              ))}
            </WorkspaceCard>
          </div>
        </div>
      </main>

      {confirmOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmOpen(false)
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            padding: 24,
            background: "rgba(0,15,46,0.58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-status-dialog"
            className="dialog-enter"
            style={{
              width: "100%",
              maxWidth: 450,
              border: "1px solid #000F2E",
              background: "#fff",
            }}
          >
            <div style={{ padding: 20, borderBottom: "1px solid #E5E7EB" }}>
              <BracketTag blue>
                [ {status === "open" ? "CLOSE JOB" : "REOPEN JOB"} ]
              </BracketTag>
              <h2
                id="detail-status-dialog"
                style={{
                  margin: "9px 0 0",
                  fontFamily: "Poppins, sans-serif",
                  fontSize: 22,
                  fontWeight: 400,
                  color: "#000F2E",
                }}
              >
                Backend Developer
              </h2>
            </div>
            <p
              style={{
                margin: 0,
                padding: 20,
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 13,
                lineHeight: 1.55,
                color: "#374151",
              }}
            >
              {status === "open"
                ? "Candidates will no longer see this role or submit new applications. Existing applicant records stay available."
                : "The role will return to candidate search and accept new applications."}
            </p>
            <div
              style={{
                padding: "14px 20px",
                borderTop: "1px solid #E5E7EB",
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
              }}
            >
              <button
                onClick={() => setConfirmOpen(false)}
                style={{
                  height: 38,
                  padding: "0 14px",
                  border: "1px solid #C8CDD6",
                  borderRadius: 0,
                  background: "#fff",
                  color: "#000F2E",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 10,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                className={status === "open" ? "danger-button" : undefined}
                onClick={toggleStatus}
                style={{
                  height: 38,
                  padding: "0 14px",
                  border: 0,
                  borderRadius: 0,
                  background: status === "open" ? "#B42318" : "#0043CA",
                  color: "#fff",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 10,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {status === "open" ? "Close job" : "Reopen job"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="toast-enter"
          style={{
            position: "fixed",
            right: 22,
            bottom: 22,
            zIndex: 90,
            maxWidth: 350,
            padding: "13px 16px",
            background: "#fff",
            border: "1px solid #000F2E",
            borderLeft: "3px solid #0043CA",
            color: "#000F2E",
            fontFamily: "Instrument Sans, sans-serif",
            fontSize: 13,
          }}
        >
          {notice}
        </div>
      )}
    </RecruiterShell>
  )
}

function AuthField({
  id,
  label,
  type = "text",
  placeholder,
  autoComplete,
  error,
  onValueChange,
}: {
  id: string
  label: string
  type?: string
  placeholder: string
  autoComplete?: string
  error?: string
  onValueChange?: () => void
}) {
  return (
    <label htmlFor={id} style={{ display: "block" }}>
      <span
        style={{
          display: "block",
          fontFamily: "'Courier New', monospace",
          fontSize: 10,
          fontWeight: 500,
          letterSpacing: "0.1em",
          color: "#6B7280",
          marginBottom: 8,
        }}
      >
        [ {label.toUpperCase()} ]
      </span>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={onValueChange}
        style={{
          width: "100%",
          height: 48,
          padding: "0 14px",
          border: `1px solid ${error ? "#DC2626" : "#C8CDD6"}`,
          borderRadius: 0,
          outline: "none",
          background: "#fff",
          color: "#000F2E",
          fontFamily: "Instrument Sans, sans-serif",
          fontSize: 15,
        }}
        onFocus={(event) => {
          event.currentTarget.style.borderColor = error ? "#DC2626" : "#0043CA"
        }}
        onBlur={(event) => {
          event.currentTarget.style.borderColor = error ? "#DC2626" : "#C8CDD6"
        }}
      />
      {error && (
        <span
          id={`${id}-error`}
          role="alert"
          style={{
            display: "block",
            marginTop: 7,
            color: "#DC2626",
            fontFamily: "'Courier New', monospace",
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.06em",
          }}
        >
          [ {error.toUpperCase()} ]
        </span>
      )}
    </label>
  )
}

function AuthSubmitButton({ label }: { label: string }) {
  return (
    <button
      type="submit"
      style={{
        width: "100%",
        height: 48,
        display: "flex",
        alignItems: "stretch",
        padding: 0,
        border: 0,
        borderRadius: 0,
        background: "#0043CA",
        color: "#fff",
        cursor: "pointer",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          padding: "0 18px",
          fontFamily: "Instrument Sans, sans-serif",
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        {label}
      </span>
      <span
        style={{
          width: 48,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#00329A",
        }}
      >
        <RightArrow color="#fff" />
      </span>
    </button>
  )
}

function AuthPage({
  mode,
  onNavigate,
}: {
  mode: "login" | "register"
  onNavigate: (view: AppView) => void
}) {
  const isLogin = mode === "login"
  const [role, setRole] = useState<AccountRole>("recruiter")
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    setErrors({})
  }, [mode])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fullName = String(data.get("full-name") || "").trim()
    const email = String(data.get("email") || "").trim()
    const password = String(data.get("password") || "")
    const nextErrors: Record<string, string> = {}

    if (!isLogin && !fullName) nextErrors["full-name"] = "Full name is required"
    if (!email) nextErrors.email = "Email address is required"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      nextErrors.email = "Enter a valid email address"
    if (!password) nextErrors.password = "Password is required"
    else if (password.length < 8)
      nextErrors.password = "Use at least 8 characters"
    if (!isLogin && !data.get("terms"))
      nextErrors.terms = "Accept the terms to continue"

    setErrors(nextErrors)
    const firstError = Object.keys(nextErrors)[0]
    if (firstError) {
      window.setTimeout(() => document.getElementById(firstError)?.focus(), 0)
      return
    }

    onNavigate(isLogin ? "candidate" : "login")
  }

  const clearError = (field: string) => {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  return (
    <main
      className="auth-layout screen-enter"
      style={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: "minmax(320px, 0.85fr) minmax(520px, 1.15fr)",
        background: "#fff",
      }}
    >
      <section
        className="auth-brand-panel"
        style={{
          minHeight: "100vh",
          background: "#0043CA",
          color: "#fff",
          padding: "32px clamp(32px, 5vw, 72px) 48px",
          display: "flex",
          flexDirection: "column",
          borderRight: "1px solid #000F2E",
        }}
      >
        <button
          onClick={() => onNavigate("landing")}
          style={{
            alignSelf: "flex-start",
            border: 0,
            padding: 0,
            background: "transparent",
            color: "#fff",
            fontFamily: "Poppins, sans-serif",
            fontSize: 19,
            fontWeight: 500,
            letterSpacing: -0.4,
            cursor: "pointer",
          }}
        >
          Match.Wise
        </button>

        <div style={{ margin: "auto 0" }}>
          <div
            style={{
              display: "inline-block",
              padding: "5px 10px",
              background: "#000F2E",
              fontFamily: "'Courier New', monospace",
              fontSize: 10,
              letterSpacing: "0.1em",
              marginBottom: 24,
            }}
          >
            [ {isLogin ? "WELCOME BACK" : "BUILD YOUR WORKSPACE"} ]
          </div>
          <h1
            style={{
              fontFamily: "Poppins, sans-serif",
              fontWeight: 300,
              fontSize: "clamp(44px, 6vw, 72px)",
              lineHeight: 1.02,
              letterSpacing: -1.4,
              margin: 0,
              maxWidth: 560,
            }}
          >
            {isLogin ? (
              <>
                Your hiring
                <br />
                work continues.
              </>
            ) : (
              <>
                Better matches
                <br />
                start here.
              </>
            )}
          </h1>
          <p
            style={{
              maxWidth: 460,
              margin: "26px 0 0",
              fontFamily: "Instrument Sans, sans-serif",
              fontSize: 17,
              lineHeight: 1.6,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            {isLogin
              ? "Return to your jobs, applications, interviews, and evidence-backed recommendations."
              : "Create a role-aware account for transparent recruiting or a clearer candidate experience."}
          </p>
        </div>

        <div
          style={{
            minHeight: 84,
            borderTop: "1px solid rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "flex-end",
            paddingBottom: 4,
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M11 4v14M4 11h14' stroke='rgba(255,255,255,0.1)' stroke-width='1'/%3E%3C/svg%3E\")",
            backgroundSize: "22px 22px",
          }}
        >
          <span
            style={{
              fontFamily: "'Courier New', monospace",
              fontSize: 10,
              letterSpacing: "0.1em",
              color: "rgba(255,255,255,0.65)",
            }}
          >
            [ EXPLAINABLE • AUDITABLE • HUMAN-CONTROLLED ]
          </span>
        </div>
      </section>

      <section
        className="auth-form-panel"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px clamp(32px, 7vw, 96px)",
          position: "relative",
        }}
      >
        <button
          onClick={() => onNavigate("landing")}
          aria-label="Back to landing page"
          style={{
            position: "absolute",
            top: 28,
            right: 32,
            width: 38,
            height: 38,
            border: "1px solid #C8CDD6",
            borderRadius: 0,
            background: "#fff",
            color: "#000F2E",
            fontFamily: "Inter, sans-serif",
            fontSize: 18,
            cursor: "pointer",
          }}
        >
          ×
        </button>

        <div style={{ width: "100%", maxWidth: 470 }}>
          <BracketTag blue>
            [ {isLogin ? "SECURE SIGN IN" : "CREATE ACCOUNT"} ]
          </BracketTag>
          <h2
            style={{
              margin: "14px 0 8px",
              fontFamily: "Poppins, sans-serif",
              fontWeight: 300,
              fontSize: 38,
              lineHeight: 1.15,
              letterSpacing: -0.7,
              color: "#000F2E",
            }}
          >
            {isLogin
              ? "Sign in to Match.Wise"
              : "Choose how you’ll use Match.Wise"}
          </h2>
          <p
            style={{
              margin: "0 0 30px",
              fontFamily: "Instrument Sans, sans-serif",
              fontSize: 15,
              lineHeight: 1.55,
              color: "#6B7280",
            }}
          >
            {isLogin
              ? "Use the email and password associated with your account."
              : "Your role sets up the right dashboard and permissions."}
          </p>

          {isLogin && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                marginBottom: 24,
                border: "1px solid #D8DDE6",
              }}
            >
              <button
                type="button"
                onClick={() => onNavigate("candidate")}
                style={{
                  minHeight: 58,
                  padding: "10px 12px",
                  border: 0,
                  borderRight: "1px solid #D8DDE6",
                  background: "#F8FAFC",
                  color: "#000F2E",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    display: "block",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Candidate demo
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: 4,
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 10,
                    color: "#6B7280",
                  }}
                >
                  Open your job search
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("recruiter")}
                style={{
                  minHeight: 58,
                  padding: "10px 12px",
                  border: 0,
                  background: "#F8FAFC",
                  color: "#000F2E",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    display: "block",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Recruiter demo
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: 4,
                    fontFamily: "Instrument Sans, sans-serif",
                    fontSize: 10,
                    color: "#6B7280",
                  }}
                >
                  Open hiring overview
                </span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {!isLogin && (
              <div style={{ marginBottom: 22 }}>
                <div
                  style={{
                    fontFamily: "'Courier New', monospace",
                    fontSize: 10,
                    fontWeight: 500,
                    letterSpacing: "0.1em",
                    color: "#6B7280",
                    marginBottom: 8,
                  }}
                >
                  [ I AM A ]
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}
                >
                  {(["recruiter", "candidate"] as AccountRole[]).map(
                    (option) => {
                      const active = role === option
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setRole(option)}
                          style={{
                            minHeight: 76,
                            padding: "13px 14px",
                            border: "1px solid",
                            borderColor: active ? "#0043CA" : "#C8CDD6",
                            borderRight:
                              option === "recruiter" ? "none" : undefined,
                            borderRadius: 0,
                            background: active ? "#0043CA" : "#fff",
                            color: active ? "#fff" : "#000F2E",
                            textAlign: "left",
                            cursor: "pointer",
                          }}
                        >
                          <span
                            style={{
                              display: "block",
                              fontFamily: "Inter, sans-serif",
                              fontSize: 13,
                              fontWeight: 600,
                              textTransform: "capitalize",
                              marginBottom: 5,
                            }}
                          >
                            {option}
                          </span>
                          <span
                            style={{
                              display: "block",
                              fontFamily: "Instrument Sans, sans-serif",
                              fontSize: 11,
                              lineHeight: 1.35,
                              opacity: active ? 0.72 : 0.55,
                            }}
                          >
                            {option === "recruiter"
                              ? "Post jobs and review talent"
                              : "Find roles and track applications"}
                          </span>
                        </button>
                      )
                    },
                  )}
                </div>
              </div>
            )}

            <div style={{ display: "grid", gap: 20 }}>
              {!isLogin && (
                <AuthField
                  id="full-name"
                  label="Full name"
                  placeholder="Your full name"
                  autoComplete="name"
                  error={errors["full-name"]}
                  onValueChange={() => clearError("full-name")}
                />
              )}
              <AuthField
                id="email"
                label="Email address"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                error={errors.email}
                onValueChange={() => clearError("email")}
              />
              <AuthField
                id="password"
                label="Password"
                type="password"
                placeholder={
                  isLogin ? "Enter your password" : "At least 8 characters"
                }
                autoComplete={isLogin ? "current-password" : "new-password"}
                error={errors.password}
                onValueChange={() => clearError("password")}
              />
            </div>

            {isLogin ? (
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-start",
                  alignItems: "center",
                  margin: "16px 0 24px",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 12,
                    color: "#6B7280",
                  }}
                >
                  <input type="checkbox" style={{ accentColor: "#0043CA" }} />
                  Keep me signed in
                </label>
              </div>
            ) : (
              <div style={{ margin: "16px 0 24px" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 11,
                    lineHeight: 1.45,
                    color: errors.terms ? "#DC2626" : "#6B7280",
                  }}
                >
                  <input
                    id="terms"
                    name="terms"
                    type="checkbox"
                    aria-invalid={Boolean(errors.terms)}
                    onChange={() => clearError("terms")}
                    style={{ accentColor: "#0043CA", marginTop: 2 }}
                  />
                  I agree to the Terms and Privacy Policy and understand that
                  hiring decisions remain under human control.
                </label>
                {errors.terms && (
                  <span
                    role="alert"
                    style={{
                      display: "block",
                      marginTop: 7,
                      color: "#DC2626",
                      fontFamily: "'Courier New', monospace",
                      fontSize: 9,
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                    }}
                  >
                    [ {errors.terms.toUpperCase()} ]
                  </span>
                )}
              </div>
            )}

            <AuthSubmitButton
              label={isLogin ? "Sign in securely" : `Create ${role} account`}
            />
          </form>

          <div
            style={{
              marginTop: 26,
              paddingTop: 22,
              borderTop: "1px solid #E5E7EB",
              textAlign: "center",
              fontFamily: "Instrument Sans, sans-serif",
              fontSize: 14,
              color: "#6B7280",
            }}
          >
            {isLogin ? "New to Match.Wise?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => onNavigate(isLogin ? "register" : "login")}
              style={{
                border: 0,
                padding: 0,
                background: "transparent",
                color: "#0043CA",
                fontFamily: "inherit",
                fontSize: "inherit",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {isLogin ? "Create an account" : "Sign in"}
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

const PIXELCRAFT_NAV = [
  { group: "Home", pages: ["Workspace", "Project overview"] },
  {
    group: "Reference",
    pages: ["Reserved words", "Operators & delimiters", "Language at a glance", "Cheat sheets"],
  },
  {
    group: "Lexical",
    pages: ["Token table", "Token summary", "Line-by-line DFA", "Complete DFA", "Lexical errors"],
  },
  {
    group: "Syntax",
    pages: ["Syntax overview", "Grammar & BNF", "FIRST & FOLLOW", "CST / AST", "Syntax errors"],
  },
  {
    group: "Semantic",
    pages: ["Annotated tree", "Symbol table", "Type checking", "Activation records"],
  },
  {
    group: "ICG",
    pages: ["Three-address code", "Quadruples", "Backpatching", "Basic blocks", "CFG"],
  },
  {
    group: "Optimize",
    pages: ["Constant folding", "Common subexpressions", "Dead code", "Before / after"],
  },
  {
    group: "Target",
    pages: ["Liveness", "Register allocation", "Frame layout", "PCASM assembly", "Generated JavaScript"],
  },
  { group: "Execution", pages: ["VM trace", "Canvas", "Runtime errors", "Export HTML"] },
  { group: "Grammar Lab", pages: ["Paste any grammar"] },
  {
    group: "Evaluate",
    pages: ["Viva bank", "Demo script", "Requirement checklist", "Self-test", "Release evidence"],
  },
]

const PIXELCRAFT_DEMO = `canvas 640, 360;

fn petal(x: int, y: int, size: int) {
  color("#0043CA");
  circle(x, y, size);
}

fn main() {
  let angle: int = 0;
  repeat 6 {
    petal(320, 180, 48);
    rotate(angle);
    angle = angle + 60;
  }
}`

type PixelBuildState = "not-run" | "stale" | "verified"
type PixelRunState = "not-run" | "stopped" | "running"

function PixelCraftStudio({ onHome }: { onHome: () => void }) {
  const [openGroup, setOpenGroup] = useState("Home")
  const [activePage, setActivePage] = useState("Workspace")
  const [source, setSource] = useState("")
  const [buildState, setBuildState] = useState<PixelBuildState>("not-run")
  const [runState, setRunState] = useState<PixelRunState>("not-run")
  const [editorOpen, setEditorOpen] = useState(true)
  const [resultsOpen, setResultsOpen] = useState(false)
  const [resultTab, setResultTab] = useState<"Tokens" | "Symbols" | "Canvas">(
    "Tokens",
  )
  const [notice, setNotice] = useState("")

  const tokenCount =
    source.match(/[A-Za-z_]\w*|\d+|"(?:[^"\\]|\\.)*"|[{}();,+*=]/g)?.length ??
    0
  const symbolCount = source
    ? new Set(source.match(/\b(?:petal|main|angle|x|y|size)\b/g) ?? []).size
    : 0

  const loadDemo = () => {
    setSource(PIXELCRAFT_DEMO)
    setBuildState("stale")
    setRunState("not-run")
    setNotice("Demo loaded. Compile to produce current evidence.")
  }

  const compile = () => {
    if (!source.trim()) {
      setNotice("Load the demo or enter source before compiling.")
      return
    }
    setBuildState("verified")
    setRunState("stopped")
    setResultTab("Tokens")
    setResultsOpen(true)
    setNotice("Build verified. 9 of 9 phases passed.")
  }

  const run = () => {
    if (buildState !== "verified") {
      setNotice("Compile the current source before running.")
      return
    }
    setRunState("running")
    setResultTab("Canvas")
    setResultsOpen(true)
    setNotice("Program running in the isolated Canvas worker.")
  }

  const navigate = (group: string, page: string) => {
    setOpenGroup(group)
    setActivePage(page)
  }

  const buildTone =
    buildState === "verified"
      ? "good"
      : buildState === "stale"
        ? "warn"
        : "neutral"
  const buildLabel =
    buildState === "verified"
      ? "Verified"
      : buildState === "stale"
        ? "Source changed"
        : "Not run"

  return (
    <div className="pixel-studio screen-enter">
      <aside className="pixel-sidebar">
        <button className="pixel-brand" onClick={onHome}>
          PixelCraft
          <span>STUDIO / V2</span>
        </button>
        <label className="pixel-nav-search">
          <span aria-hidden="true">/</span>
          <input aria-label="Filter destinations" placeholder="Filter pages" />
        </label>
        <nav aria-label="PixelCraft Studio">
          {PIXELCRAFT_NAV.map((section) => {
            const isOpen = openGroup === section.group
            return (
              <div className="pixel-nav-group" key={section.group}>
                <button
                  className={isOpen ? "open" : ""}
                  onClick={() => setOpenGroup(isOpen ? "" : section.group)}
                >
                  <span>{section.group}</span>
                  <small>{section.pages.length}</small>
                  <b aria-hidden="true">›</b>
                </button>
                {isOpen && (
                  <div className="pixel-nav-pages">
                    {section.pages.map((page) => (
                      <button
                        key={page}
                        className={activePage === page ? "active" : ""}
                        onClick={() => navigate(section.group, page)}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
        <div className="pixel-sidebar-footer">
          <kbd>CTRL K</kbd>
          <span>Command palette</span>
        </div>
      </aside>

      <div className="pixel-app">
        <header className="pixel-topbar">
          <div className="pixel-breadcrumb">
            <span>{openGroup || "Studio"}</span>
            <b>/</b>
            {activePage}
          </div>
          <div className="pixel-file">
            <span aria-hidden="true">□</span>
            flower.pxl
            {buildState === "stale" && <i />}
          </div>
          <button
            className="pixel-command"
            onClick={() => setNotice("Command palette is ready for navigation and actions.")}
          >
            / Search commands <kbd>⌘ K</kbd>
          </button>
          <div className="pixel-actions">
            <WorkspaceBadge tone={buildTone}>{buildLabel}</WorkspaceBadge>
            <button onClick={loadDemo}>Demo</button>
            <button
              className="pixel-compile"
              onClick={compile}
            >
              Compile
            </button>
            <button
              className="pixel-run"
              disabled={buildState !== "verified"}
              onClick={run}
            >
              ▷ Run
            </button>
            <button onClick={() => setEditorOpen((current) => !current)}>
              {editorOpen ? "Hide editor" : "Show editor"}
            </button>
          </div>
        </header>

        {notice && (
          <button
            className="pixel-notice toast-enter"
            onClick={() => setNotice("")}
          >
            <span>{buildState === "verified" ? "✓" : "/"}</span>
            {notice}
          </button>
        )}

        {editorOpen && (
          <section className="pixel-editor">
            <header>
              <div>
                <span className="active">SOURCE</span>
                <span>flower.pxl</span>
              </div>
              <button onClick={() => setSource("")}>Clear</button>
            </header>
            <div className="pixel-editor-body">
              <div className="pixel-lines">
                {Array.from(
                  { length: Math.max(10, source.split("\n").length) },
                  (_, index) => (
                    <span key={index}>{index + 1}</span>
                  ),
                )}
              </div>
              <textarea
                aria-label="PixelCraft source editor"
                spellCheck={false}
                value={source}
                placeholder={
                  "// Load the demo or write a PixelCraft program\n\ncanvas 640, 360;"
                }
                onChange={(event) => {
                  setSource(event.target.value)
                  if (buildState === "verified") setBuildState("stale")
                  setRunState("not-run")
                }}
              />
            </div>
          </section>
        )}

        <main className="pixel-content">
          {activePage === "Workspace" ? (
            <>
              <div className="pixel-page-heading">
                <div>
                  <BracketTag blue>[ WORKSPACE ]</BracketTag>
                  <h1>PixelCraft Compiler Studio</h1>
                  <p>
                    Write a graphics program, compile every phase, inspect the
                    evidence, and run the verified result.
                  </p>
                </div>
                <div>
                  <button className="pixel-primary" onClick={loadDemo}>
                    Load demo <RightArrow color="#fff" />
                  </button>
                  <button
                    className="pixel-secondary"
                    onClick={() => navigate("Lexical", "Token table")}
                  >
                    Open pipeline <RightArrow />
                  </button>
                </div>
              </div>

              <div className="pixel-explore">
                {[
                  {
                    index: "01",
                    title: "Pipeline walkthrough",
                    body: "Follow source through every real compiler gate.",
                    group: "Lexical",
                    page: "Token table",
                  },
                  {
                    index: "02",
                    title: "Project overview",
                    body: "Understand the language, architecture, and runtime.",
                    group: "Home",
                    page: "Project overview",
                  },
                  {
                    index: "03",
                    title: "Assessment",
                    body: "Prepare with viva questions and traceable evidence.",
                    group: "Evaluate",
                    page: "Viva bank",
                  },
                ].map((card) => (
                  <button
                    key={card.index}
                    onClick={() => navigate(card.group, card.page)}
                  >
                    <span>{card.index}</span>
                    <b aria-hidden="true">□</b>
                    <h2>{card.title}</h2>
                    <p>{card.body}</p>
                    <i>
                      <RightArrow />
                    </i>
                  </button>
                ))}
              </div>

              <div className="pixel-state-grid">
                <section>
                  <header>
                    <BracketTag>[ BUILD STATE ]</BracketTag>
                    <WorkspaceBadge tone={buildTone}>
                      {buildLabel}
                    </WorkspaceBadge>
                  </header>
                  {buildState === "not-run" ? (
                    <>
                      <h2>Not run yet</h2>
                      <p>
                        Load the demo or enter source, then compile to create
                        phase evidence.
                      </p>
                    </>
                  ) : buildState === "stale" ? (
                    <>
                      <h2>Source changed — recompile</h2>
                      <p>
                        Previous artifacts are stale. Run Compile before
                        inspecting or executing this source.
                      </p>
                    </>
                  ) : (
                    <>
                      <h2>9 of 9 phases passed</h2>
                      <p>
                        The current source produced a verified executable
                        artifact.
                      </p>
                      <div className="pixel-metrics">
                        <span>
                          <b>{tokenCount}</b> tokens
                        </span>
                        <span>
                          <b>{symbolCount}</b> symbols
                        </span>
                        <span>
                          <b>0</b> errors
                        </span>
                      </div>
                    </>
                  )}
                </section>

                <section className="dot-grid">
                  <header>
                    <BracketTag>[ RUN STATE ]</BracketTag>
                    <WorkspaceBadge
                      tone={runState === "running" ? "good" : "neutral"}
                    >
                      {runState === "running"
                        ? "Running"
                        : runState === "stopped"
                          ? "Stopped"
                          : "Not run"}
                    </WorkspaceBadge>
                  </header>
                  <h2>
                    {buildState === "verified"
                      ? "Your artifact is ready."
                      : "Build your first artifact."}
                  </h2>
                  <p>
                    {buildState === "verified"
                      ? "Run the assembly-derived program or inspect its VM trace."
                      : "The demo covers drawing, loops, functions, and typed values."}
                  </p>
                  <button
                    className="pixel-text-action"
                    onClick={buildState === "verified" ? run : loadDemo}
                  >
                    {buildState === "verified"
                      ? "Run on Canvas"
                      : "Load flower.pxl"}{" "}
                    <RightArrow />
                  </button>
                </section>
              </div>

              <div className="pixel-version">
                <span>PIXELCRAFT STUDIO V2</span>
                <span>BUILD {buildLabel.toUpperCase()}</span>
                <span>OFFLINE</span>
              </div>
            </>
          ) : (
            <section className="pixel-evidence-page">
              <header>
                <div>
                  <BracketTag blue>[ {openGroup} ]</BracketTag>
                  <h1>{activePage}</h1>
                  <p>
                    Inspect the current compiler artifact and trace it back to
                    source.
                  </p>
                </div>
                <button className="pixel-primary" onClick={compile}>
                  Compile source
                </button>
              </header>

              {buildState !== "verified" ? (
                <div className="pixel-empty dot-grid">
                  <span aria-hidden="true">□</span>
                  <BracketTag>[ NOT RUN ]</BracketTag>
                  <h2>No evidence yet.</h2>
                  <p>
                    Compile the current source to produce this view. Later phases
                    remain not run until every prerequisite passes.
                  </p>
                  <button className="pixel-text-action" onClick={compile}>
                    Compile source <RightArrow />
                  </button>
                </div>
              ) : (
                <div className="pixel-artifact">
                  <header>
                    <div>
                      <BracketTag>[ CURRENT ARTIFACT ]</BracketTag>
                      <h2>flower.pxl</h2>
                      <p>Verified against the current source.</p>
                    </div>
                    <div>
                      <span>
                        <b>{tokenCount}</b>TOKENS
                      </span>
                      <span>
                        <b>{symbolCount}</b>SYMBOLS
                      </span>
                      <span>
                        <b>0</b>ERRORS
                      </span>
                    </div>
                  </header>
                  <div className="pixel-table">
                    <div className="head">
                      <span>INDEX</span>
                      <span>ARTIFACT</span>
                      <span>VALUE</span>
                      <span>ORIGIN</span>
                    </div>
                    {[
                      ["001", "PROGRAM", activePage.toUpperCase(), "1:1—14:2"],
                      ["002", "FUNCTION", "petal(x, y, size)", "3:1—6:2"],
                      ["003", "FUNCTION", "main()", "8:1—14:2"],
                      ["004", "STATUS", "verified", "current build"],
                    ].map((row) => (
                      <div key={row[0]}>
                        {row.map((cell) => (
                          <span key={cell}>{cell}</span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </main>

        {resultsOpen && (
          <section className="pixel-results">
            <header>
              {(["Tokens", "Symbols", "Canvas"] as const).map((tab) => (
                <button
                  key={tab}
                  className={resultTab === tab ? "active" : ""}
                  onClick={() => setResultTab(tab)}
                >
                  {tab.toUpperCase()}
                  {tab === "Tokens" && <span>{tokenCount}</span>}
                  {tab === "Symbols" && <span>{symbolCount}</span>}
                </button>
              ))}
              <button
                className="close"
                aria-label="Close results"
                onClick={() => setResultsOpen(false)}
              >
                ×
              </button>
            </header>
            <div>
              {resultTab === "Tokens" ? (
                <>
                  <span>001</span>
                  <b>KEYWORD</b>
                  <code>canvas</code>
                  <small>1:1—1:7</small>
                  <span>002</span>
                  <b>NUMBER</b>
                  <code>640</code>
                  <small>1:8—1:11</small>
                </>
              ) : resultTab === "Symbols" ? (
                <>
                  <span>001</span>
                  <b>FUNCTION</b>
                  <code>petal</code>
                  <small>GLOBAL SCOPE</small>
                  <span>002</span>
                  <b>FUNCTION</b>
                  <code>main</code>
                  <small>GLOBAL SCOPE</small>
                </>
              ) : (
                <p>
                  {runState === "running"
                    ? "Canvas is receiving verified draw commands."
                    : "Run the verified artifact to open Canvas output."}
                </p>
              )}
            </div>
          </section>
        )}

        <footer className="pixel-statusbar">
          <div>
            {["LEX", "SYN", "SEM", "ICG", "OPT", "TGT", "ASM", "JS", "RUN"].map(
              (phase) => (
                <span
                  key={phase}
                  className={buildState === "verified" ? "pass" : ""}
                >
                  <i />
                  {phase}
                </span>
              ),
            )}
          </div>
          <div>
            <span>
              {buildState === "verified" ? "9 OF 9 PASSED" : "0 OF 9 PASSED"}
            </span>
            <span>{symbolCount} SYMBOLS</span>
            <span>OFFLINE</span>
          </div>
        </footer>
      </div>
    </div>
  )
}

// ── Main App ───────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState<AppView>(() => {
    if (window.location.pathname === "/studio") return "studio"
    if (window.location.pathname === "/login") return "studio"
    if (window.location.pathname === "/register") return "studio"
    if (window.location.pathname.startsWith("/recruiter/jobs/"))
      return "recruiterJobDetail"
    if (window.location.pathname === "/recruiter/jobs") return "recruiterJobs"
    if (window.location.pathname === "/recruiter") return "recruiter"
    if (window.location.pathname === "/candidate/resume")
      return "candidateResume"
    if (window.location.pathname === "/candidate/applications")
      return "candidateApplications"
    if (window.location.pathname === "/candidate/jobs") return "candidateJobs"
    if (window.location.pathname === "/candidate") return "candidate"
    return "landing"
  })
  const [activeAgent, setActiveAgent] = useState("post")
  const [copied, setCopied] = useState(false)
  const [hoveredNav, setHoveredNav] = useState<string | null>(null)

  const handleCopy = () => {
    navigator.clipboard.writeText(WORKFLOW_DETAILS[activeAgent])
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const navigateTo = (nextView: AppView) => {
    if (nextView === "login" || nextView === "register") nextView = "studio"
    const path =
      nextView === "studio"
        ? "/studio"
        : nextView === "login"
        ? "/login"
        : nextView === "register"
          ? "/register"
          : nextView === "candidate"
            ? "/candidate"
            : nextView === "candidateJobs"
              ? "/candidate/jobs"
              : nextView === "candidateApplications"
                ? "/candidate/applications"
                : nextView === "candidateResume"
                  ? "/candidate/resume"
                  : nextView === "recruiter"
                    ? "/recruiter"
                    : nextView === "recruiterJobs"
                      ? "/recruiter/jobs"
                      : nextView === "recruiterJobDetail"
                        ? "/recruiter/jobs/backend-developer"
                        : "/"
    window.history.pushState({}, "", path)
    setView(nextView)
    window.scrollTo({ top: 0, behavior: "auto" })
  }

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === "/studio") setView("studio")
      else if (window.location.pathname === "/login") setView("studio")
      else if (window.location.pathname === "/register") setView("studio")
      else if (window.location.pathname.startsWith("/recruiter/jobs/"))
        setView("recruiterJobDetail")
      else if (window.location.pathname === "/recruiter/jobs")
        setView("recruiterJobs")
      else if (window.location.pathname === "/recruiter") setView("recruiter")
      else if (window.location.pathname === "/candidate/resume")
        setView("candidateResume")
      else if (window.location.pathname === "/candidate/applications")
        setView("candidateApplications")
      else if (window.location.pathname === "/candidate/jobs")
        setView("candidateJobs")
      else if (window.location.pathname === "/candidate") setView("candidate")
      else setView("landing")
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  if (view === "studio") {
    return <PixelCraftStudio onHome={() => navigateTo("landing")} />
  }

  if (view === "candidate") {
    return (
      <CandidateDashboard
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "candidateJobs") {
    return (
      <CandidateBrowseJobs
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "candidateApplications") {
    return (
      <CandidateApplicationsPage
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "candidateResume") {
    return (
      <CandidateResumePage
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "recruiter") {
    return (
      <RecruiterOverview
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "recruiterJobs") {
    return (
      <RecruiterJobsPage
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  if (view === "recruiterJobDetail") {
    return (
      <RecruiterJobDetailPage
        onSignOut={() => navigateTo("login")}
        onNavigate={navigateTo}
      />
    )
  }

  return (
    <div
      className="screen-enter"
      style={{ minHeight: "100vh", overflowX: "hidden", background: "#fff" }}
    >
      <style>{`
        /* Nav links — square bg animation on hover */
        .nav-item {
          position: relative;
          font-family: 'Inter', sans-serif; font-size: 14px;
          color: #111827;
          padding: 0 10px; height: 48px;
          display: inline-flex; align-items: center;
          cursor: pointer; white-space: nowrap;
          border: none; outline: none;
          background: transparent; font-weight: 400;
          border-radius: 0; z-index: 0;
          transition: color 0.14s;
        }
        .nav-item::before {
          content: '';
          position: absolute; inset: 8px 0;
          background: #dce8ff;
          transform: scale(0.6);
          opacity: 0;
          transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), opacity 0.14s ease;
          z-index: -1;
        }
        .nav-item:hover::before, .nav-item.active::before {
          transform: scale(1);
          opacity: 1;
        }
        .nav-item:hover, .nav-item.active { color: #0043CA; font-weight: 500; }

        /* Arrow slide-up — shared animation for all CTA boxes */
        .arrow-icon-wrap { display: flex; align-items: center; justify-content: center; }
        .btn-book-nav:hover .arrow-icon-wrap,
        .btn-book-hero:hover .arrow-icon-wrap {
          animation: arrowSlideUp 0.26s cubic-bezier(0.4,0,0.2,1) forwards;
        }
        @keyframes arrowSlideUp {
          0%   { transform: translateY(0); opacity: 1; }
          44%  { transform: translateY(-130%); opacity: 0; }
          45%  { transform: translateY(130%); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
        }
        .btn-book-nav { transition: background 0.14s; }
        .btn-book-nav:hover { background: #1255D4 !important; }
        .btn-book-hero { transition: background 0.14s; }
        .btn-book-hero:hover { background: #f0f4ff !important; }

        /* Sign in — square status mark */
        .btn-sign-in {
          display: inline-flex; align-items: stretch;
          height: 34px; padding: 0;
          background: #fff; color: #000F2E;
          font-family: 'Inter', sans-serif; font-size: 13.5px; font-weight: 400;
          border: 1px solid #C8CDD6; cursor: pointer;
          transition: border-color 0.14s;
          white-space: nowrap; border-radius: 0; overflow: hidden;
        }
        .btn-sign-in:hover { border-color: #8898B0; }
        .btn-sign-in .sign-label { display: flex; align-items: center; padding: 0 14px; }
        .btn-sign-in .sign-box {
          width: 34px; display: flex; align-items: center; justify-content: center;
          background: #EEF3FB; border-left: 1px solid #C8CDD6;
          overflow: hidden; flex-shrink: 0;
          transition: background 0.14s;
        }
        .btn-sign-in:hover .sign-box { background: #dce8ff; }
        .sign-square {
          width: 8px; height: 8px; display: block;
          background: #0043CA;
          transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1);
        }
        .btn-sign-in:hover .sign-square { transform: scale(0.72); }

        /* Hero primary action */
        .btn-api-key {
          display: inline-flex; align-items: center;
          height: 40px; padding: 0 22px;
          background: #1b3f9e; color: #fff;
          font-family: 'Instrument Sans', sans-serif; font-size: 14px; font-weight: 500;
          border: none; cursor: pointer; white-space: nowrap;
          transition: background 0.15s;
        }
        .btn-api-key:hover { background: #2450bc; }

        /* Dot grid (white bg) */
        .dot-grid {
          background-image: radial-gradient(circle, #D1D5DB 1.2px, transparent 1.2px);
          background-size: 14px 14px;
        }
        /* Plus grid (dark bg) */
        .plus-grid {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M11 4v14M4 11h14' stroke='rgba(255,255,255,0.1)' stroke-width='1'/%3E%3C/svg%3E");
          background-size: 22px 22px;
        }

        /* Code */
        .code-block {
          background: #f4f6fa; border: 1px solid #e2e8f0; border-top: none;
          font-family: 'Courier New', monospace; font-size: 13px; line-height: 1.65;
          padding: 18px 20px; color: #000F2E; overflow-x: auto;
        }
        .code-url { color: #0043CA; }
        .code-string { color: #059669; }
        .code-comment { color: #9CA3AF; }
        .inline-code {
          font-family: 'Courier New', monospace; font-size: 12px;
          background: rgba(0,67,202,0.12); color: #0043CA;
          padding: 2px 6px; border-radius: 2px;
        }

        /* Tab */
        .tab-item {
          display: flex; align-items: center; gap: 8px;
          padding: 12px 16px;
          font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 400;
          color: #374151; cursor: pointer;
          border-right: 1px solid #E5E7EB; border-bottom: 1px solid #E5E7EB;
          background: #fff; transition: background 0.12s;
        }
        .tab-item:nth-child(3n) { border-right: none; }
        .tab-item:nth-child(4), .tab-item:nth-child(5), .tab-item:nth-child(6) { border-bottom: none; }
        .tab-item.active { background: #EEF3FB; color: #0043CA; font-weight: 500; }
        .tab-item:hover:not(.active) { background: #f8fafc; }

        /* Testimonial */
        .testimonial-card { border: 1px solid #E5E7EB; padding: 28px; background: #fff; }

        /* Numbered brackets */
        .num-item {
          font-family: 'Courier New', monospace; font-size: 11px; font-weight: 500;
          letter-spacing: 0.09em; color: #000F2E; opacity: 0.45; line-height: 2;
          text-transform: uppercase;
        }

        /* Stat number (large blue) */
        .stat-num {
          font-family: 'Poppins', sans-serif; font-weight: 300;
          color: #0043CA; line-height: 1; letter-spacing: -2px;
          margin: 0;
        }

        /* Bar chart bar */
        .bar-track {
          height: 16px; width: 100%; position: relative; display: flex; align-items: center;
        }
        .bar-fill { height: 14px; background: #0043CA; }
        .bar-dotted {
          height: 14px; flex: 1;
          background-image: radial-gradient(circle, #9CA3AF 1px, transparent 1px);
          background-size: 8px 8px;
        }
        .bar-fill-gray { height: 14px; background: #9CA3AF; }

        /* Pipeline chips */
        .pipeline {
          display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 20px;
        }
        .chip-dark {
          padding: 5px 12px; background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.2);
          color: rgba(255,255,255,0.85); font-family: 'Inter', sans-serif;
          font-size: 11px; font-weight: 600; letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .chip-arrow {
          color: rgba(255,255,255,0.35); font-size: 12px;
        }

        /* Product row divider line */
        .product-row {
          display: flex; align-items: center;
          padding: 80px 32px;
          position: relative;
          border-top: 1px solid rgba(255,255,255,0.08);
        }

        /* Footer links */
        .footer-link {
          display: block; font-family: 'Inter', sans-serif; font-size: 15px;
          color: #000F2E; text-decoration: none; line-height: 2.2;
          transition: color 0.12s;
        }
        .footer-link:hover { color: #0043CA; }

        /* Parsing card */
        .parse-card { padding: 36px 28px; border-right: 1px solid #E5E7EB; }
        .parse-card:last-child { border-right: none; }
        .parse-tag {
          display: inline-block; padding: 3px 10px;
          background: #F1F5F9; color: #374151;
          font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 600;
          letter-spacing: 0.06em; text-transform: uppercase;
          margin-bottom: 18px;
        }
      `}</style>

      {/* ── NAVBAR ──────────────────────────────────────────── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "#fff",
          borderBottom: "1px solid #E5E7EB",
          borderTop: "2.5px solid #0043CA",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            padding: "0 32px",
            height: 48,
          }}
        >
          <button
            onClick={() => navigateTo("landing")}
            style={{
              textDecoration: "none",
              marginRight: 36,
              flexShrink: 0,
              padding: 0,
              border: 0,
              background: "transparent",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 500,
                fontSize: 18,
                color: "#0043CA",
                letterSpacing: -0.4,
              }}
            >
              PixelCraft
            </span>
          </button>
          <div
            style={{ display: "flex", alignItems: "stretch", gap: 20, flex: 1 }}
          >
            {[
              "Studio",
              "How it works",
              "Language",
              "Execution",
              "Assessment",
            ].map((link) => (
              <button
                key={link}
                className={`nav-item${hoveredNav === link ? " active" : ""}`}
                onMouseEnter={() => setHoveredNav(link)}
                onMouseLeave={() => setHoveredNav(null)}
              >
                {link}
              </button>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexShrink: 0,
            }}
          >
            <button className="btn-sign-in" onClick={() => navigateTo("studio")}>
              <span className="sign-label">Documentation</span>
              <span className="sign-box">
                <span className="sign-square" aria-hidden="true" />
              </span>
            </button>
            <BookDemoBtn variant="nav" onClick={() => navigateTo("studio")} />
          </div>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────── */}
      <section
        style={{
          background: "#0043CA",
          minHeight: "calc(100vh - 50px)",
          display: "flex",
          alignItems: "center",
          padding: "80px 32px",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            width: "100%",
            display: "flex",
            alignItems: "flex-start",
            gap: 40,
          }}
        >
          <div style={{ flex: "0 0 57%" }}>
            <div style={{ marginBottom: 22 }}>
              <span
                style={{
                  display: "inline-block",
                  background: "#000F2E",
                  color: "rgba(255,255,255,0.88)",
                  fontFamily: "'Courier New', monospace",
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  padding: "5px 12px",
                }}
              >
                [ OFFLINE • EVIDENCE-DRIVEN ]
              </span>
            </div>
            <h1
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(56px, 7.5vw, 84px)",
                lineHeight: 1.0,
                color: "#fff",
                margin: 0,
                letterSpacing: -1.8,
              }}
            >
              See every phase,
              <br />
              from code to canvas.
            </h1>
          </div>
          <div style={{ flex: "1 1 40%", paddingTop: 4 }}>
            <p
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 500,
                fontSize: 18,
                lineHeight: 1.4,
                color: "#fff",
                margin: "0 0 8px",
              }}
            >
              A real compiler you can inspect.
            </p>
            <p
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: 18,
                lineHeight: 1.5,
                color: "rgba(255,255,255,0.62)",
                margin: "0 0 32px",
              }}
            >
              Write a small statically typed graphics program, compile every
              transformation, and run the verified result on Canvas.
            </p>
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <button className="btn-api-key">Explore pipeline</button>
              <BookDemoBtn
                variant="hero"
                onClick={() => navigateTo("studio")}
              />
            </div>
          </div>
        </div>
      </section>

      <DashboardPreview />

      {/* ── PLATFORM ────────────────────────────────────────── */}
      <section style={{ padding: "96px 32px 80px", background: "#fff" }}>
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            gap: 64,
          }}
        >
          <div style={{ flex: "1 1 48%" }}>
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(32px, 4.5vw, 52px)",
                lineHeight: 1.08,
                color: "#000F2E",
                margin: "0 0 22px",
                letterSpacing: -0.8,
              }}
            >
              One studio from source code
              <br />
              to rendered pixels.
            </h2>
            <p
              style={{
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 16,
                lineHeight: 1.6,
                color: "#374151",
                margin: "0 0 24px",
              }}
            >
              Real tokens, syntax trees, typed intermediate code, assembly, and
              runtime evidence in one offline educational workbench.
            </p>
            <div>
              {[
                "01 • WRITE",
                "02 • SCAN",
                "03 • ANALYZE",
                "04 • GENERATE",
                "05 • RUN",
              ].map((item) => (
                <div key={item} className="num-item">
                  [ {item} ]
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              flex: "1 1 48%",
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              className="dot-grid"
              style={{
                width: "100%",
                maxWidth: 440,
                height: 320,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IsoCube />
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section style={{ padding: "0 32px 96px", background: "#fff" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
            }}
          >
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(38px, 5vw, 60px)",
                lineHeight: 1.0,
                color: "#000F2E",
                margin: "0 0 30px",
                letterSpacing: -0.8,
              }}
            >
              Source written.
              <br />
              Evidence generated.
            </h2>
            <div style={{ paddingTop: 10 }}>
              <BracketTag>[ HOW IT WORKS ]</BracketTag>
            </div>
          </div>
          <div
            className="dot-grid"
            style={{ height: 52, width: "100%", marginBottom: 56 }}
          />
          <div style={{ display: "flex", alignItems: "flex-start", gap: 64 }}>
            <div style={{ flex: "0 0 320px" }}>
              <h3
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 400,
                  fontSize: 21,
                  color: "#000F2E",
                  margin: "0 0 10px",
                  letterSpacing: -0.3,
                }}
              >
                Move from source to Canvas.
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    display: "inline-block",
                    background: "#0043CA",
                  }}
                />
                <BracketTag>[ END-TO-END COMPILER ]</BracketTag>
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  border: "1px solid #E5E7EB",
                }}
              >
                {WORKFLOW_STEPS.map((agent) => (
                  <button
                    key={agent.id}
                    className={`tab-item${
                      activeAgent === agent.id ? " active" : ""
                    }`}
                    onClick={() => setActiveAgent(agent.id)}
                  >
                    {agent.icon}
                    {agent.label}
                  </button>
                ))}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "9px 16px",
                  background: "#f8fafc",
                  borderLeft: "1px solid #E5E7EB",
                  borderRight: "1px solid #E5E7EB",
                  cursor: "pointer",
                }}
                onClick={handleCopy}
              >
                <BracketTag blue>
                  [ {copied ? "EVIDENCE COPIED ✓" : "SELECT A COMPILER STEP"} ]
                </BracketTag>
              </div>
              <div className="code-block">
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-all",
                  }}
                >
                  {WORKFLOW_DETAILS[activeAgent]
                    .split(/(https:\/\/[^\s\\]+|"[^"]*"|#[^\n]*)/g)
                    .map((part, i) => {
                      if (part.startsWith("https://"))
                        return (
                          <span key={i} className="code-url">
                            {part}
                          </span>
                        )
                      if (part.startsWith('"'))
                        return (
                          <span key={i} className="code-string">
                            {part}
                          </span>
                        )
                      if (part.startsWith("#"))
                        return (
                          <span key={i} className="code-comment">
                            {part}
                          </span>
                        )
                      return <span key={i}>{part}</span>
                    })}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SOCIAL PROOF ─────────────────────────────────────── */}
      <section
        style={{
          padding: "80px 32px",
          background: "#fff",
          borderTop: "1px solid #E5E7EB",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 64,
              marginBottom: 52,
            }}
          >
            <div
              className="dot-grid"
              style={{ flex: "1 1 50%", height: 100 }}
            />
            <div style={{ flex: "1 1 50%" }}>
              <p
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 400,
                  fontSize: 21,
                  lineHeight: 1.45,
                  color: "#000F2E",
                  margin: 0,
                }}
              >
                One learning environment. Every compiler artifact connected
                from the first token to the final pixel.
              </p>
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 20,
            }}
          >
            {[
              {
                name: "Compiler workspace",
                role: "Write · compile · inspect",
                badge: (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 20,
                      height: 20,
                      background: "#2563EB",
                      fontSize: 8,
                      fontWeight: 700,
                      color: "#fff",
                      fontFamily: "Inter",
                      borderRadius: 3,
                      letterSpacing: -0.5,
                    }}
                  >
                    UI
                  </span>
                ),
                quote:
                  "Move through the real compiler pipeline, inspect every artifact, and understand exactly why a later phase passed or stopped.",
                audience: "STUDIO EXPERIENCE",
              },
              {
                name: "Canvas runtime",
                role: "Run · pause · trace",
                badge: (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 20,
                      height: 20,
                      background: "#000F2E",
                      fontSize: 7,
                      fontWeight: 700,
                      color: "#fff",
                      fontFamily: "Inter",
                      letterSpacing: 0.2,
                    }}
                  >
                    VM
                  </span>
                ),
                quote:
                  "Run assembly-derived JavaScript in an isolated worker, inspect VM activity, and see bounded draw commands become pixels.",
                audience: "RUNTIME EXPERIENCE",
              },
            ].map((t) => (
              <div key={t.name} className="testimonial-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: "#E5E7EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      fontFamily: "Poppins",
                      fontWeight: 500,
                      fontSize: 14,
                      color: "#374151",
                    }}
                  >
                    {t.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <span
                        style={{
                          fontFamily: "Inter",
                          fontWeight: 600,
                          fontSize: 14,
                          color: "#000F2E",
                        }}
                      >
                        {t.name}
                      </span>
                      {t.badge}
                    </div>
                    <div
                      style={{
                        fontFamily: "Inter",
                        fontSize: 13,
                        color: "#6B7280",
                        marginTop: 1,
                      }}
                    >
                      {t.role}
                    </div>
                  </div>
                </div>
                <p
                  style={{
                    fontFamily: "Poppins, sans-serif",
                    fontWeight: 300,
                    fontSize: 18,
                    lineHeight: 1.45,
                    color: "#000F2E",
                    margin: "0 0 20px",
                  }}
                >
                  {t.quote}
                </p>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  <BracketTag blue>[ {t.audience} ]</BracketTag>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BENCHMARKS HEADER ─────────────────────────────────── */}
      <section
        style={{
          padding: "96px 32px 0",
          background: "#fff",
          borderTop: "1px solid #E5E7EB",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              marginBottom: 36,
            }}
          >
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(34px, 5vw, 56px)",
                lineHeight: 1.05,
                color: "#000F2E",
                margin: 0,
                letterSpacing: -0.8,
              }}
            >
              Every artifact has
              <br />
              a source.
            </h2>
            <div style={{ paddingTop: 8 }}>
              <BracketTag>[ TRACEABILITY ]</BracketTag>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 64,
              paddingBottom: 0,
            }}
          >
            <div
              className="dot-grid"
              style={{ flex: "1 1 54%", height: 180 }}
            />
            <div style={{ flex: "1 1 42%" }}>
              <p
                style={{
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 16,
                  lineHeight: 1.65,
                  color: "#374151",
                  margin: 0,
                }}
              >
                PixelCraft connects source spans to tokens, trees, symbols,
                intermediate instructions, assembly, generated JavaScript, and
                runtime output. Every view shows{" "}
                <code className="inline-code">verified</code>,{" "}
                <code className="inline-code">failed</code>, or
                not run—never invented evidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── BENCHMARKS STATS ─────────────────────────────────── */}
      <section style={{ background: "#fff", borderTop: "1px solid #E5E7EB" }}>
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            minHeight: 360,
          }}
        >
          {/* Left: bar charts */}
          <div
            style={{
              flex: "1 1 50%",
              padding: "64px 48px 64px 32px",
              borderRight: "1px solid #E5E7EB",
            }}
          >
            <div style={{ marginBottom: 20 }}>
              <BracketTag>[ VERIFIED COMPILER PIPELINE ]</BracketTag>
            </div>
            <div
              className="dot-grid"
              style={{ height: 32, marginBottom: 32 }}
            />

            {/* Skills bar */}
            <div style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: "Poppins, sans-serif",
                    fontWeight: 400,
                    fontSize: 16,
                    color: "#000F2E",
                  }}
                >
                  Frontend compiler gates
                </span>
                <BracketTag blue>[ 50% ]</BracketTag>
              </div>
              <div
                style={{ height: 16, background: "#0043CA", width: "100%" }}
              />
            </div>

            {/* Experience bar */}
            <div style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: "Poppins, sans-serif",
                    fontWeight: 400,
                    fontSize: 16,
                    color: "#000F2E",
                  }}
                >
                  Target + runtime gates
                </span>
                <BracketTag>[ 25% ]</BracketTag>
              </div>
              <div style={{ display: "flex", height: 16 }}>
                <div style={{ width: "50%", background: "#9CA3AF" }} />
                <div
                  style={{
                    flex: 1,
                    backgroundImage:
                      "radial-gradient(circle, #9CA3AF 1px, transparent 1px)",
                    backgroundSize: "8px 8px",
                  }}
                />
              </div>
            </div>

            <p
              style={{
                fontFamily: "Instrument Sans, sans-serif",
                fontSize: 14,
                lineHeight: 1.6,
                color: "#6B7280",
                margin: 0,
                maxWidth: 440,
              }}
            >
              A failed gate blocks every later phase. Students can inspect the
              diagnostic, correct the source, and compile again explicitly.
            </p>
          </div>

          {/* Right: big stats */}
          <div
            style={{
              flex: "1 1 50%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {[
              {
                num: "100%",
                tag: "[ SOURCE LINKED ]",
                sub: "ARTIFACTS TRACE TO SOURCE SPANS",
              },
              {
                num: "4",
                tag: "[ CORE EVIDENCE TYPES ]",
                sub: "TOKENS · TREES · TAC · ASSEMBLY",
              },
              {
                num: "0",
                tag: "[ NETWORK REQUESTS ]",
                sub: "THE COMPLETE STUDIO RUNS OFFLINE",
              },
            ].map((stat, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  padding: "36px 48px",
                  borderBottom: i < 2 ? "1px solid #E5E7EB" : "none",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <p
                  className="stat-num"
                  style={{ fontSize: "clamp(52px, 6vw, 72px)" }}
                >
                  {stat.num}
                </p>
                <div style={{ marginTop: 8 }}>
                  <BracketTag blue>{stat.tag}</BracketTag>
                  <div
                    style={{
                      fontFamily: "'Courier New', monospace",
                      fontSize: 11,
                      fontWeight: 500,
                      letterSpacing: "0.1em",
                      color: "#6B7280",
                      marginTop: 4,
                      textTransform: "uppercase",
                    }}
                  >
                    {stat.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── OBSERVABILITY / USAGE INSIGHTS ───────────────────── */}
      <section
        style={{
          padding: "80px 32px",
          background: "#fff",
          borderTop: "1px solid #E5E7EB",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            gap: 0,
          }}
        >
          {/* Left label */}
          <div style={{ flex: "0 0 200px", paddingRight: 32 }}>
            <BracketTag blue>[ COMPILER ANALYTICS • 01 ]</BracketTag>
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(28px, 3.5vw, 36px)",
                lineHeight: 1.1,
                color: "#000F2E",
                margin: "24px 0 0",
                letterSpacing: -0.5,
              }}
            >
              Build insights
            </h2>
          </div>

          {/* Center: isometric chart on dot grid */}
          <div
            className="dot-grid"
            style={{
              flex: "0 0 380px",
              height: 320,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 32px",
            }}
          >
            <IsoBarChart />
          </div>

          {/* Right: description */}
          <div style={{ flex: 1 }}>
            <p
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(16px, 2vw, 22px)",
                lineHeight: 1.5,
                color: "#000F2E",
                margin: 0,
              }}
            >
              Track phase status, token and symbol counts, diagnostics,
              instructions, register allocation, and runtime activity for the
              current source.
            </p>
          </div>
        </div>
      </section>

      {/* ── WHY MATCH.WISE (dark) ────────────────────────────── */}
      <section
        style={{
          background: "#000F2E",
          padding: "100px 32px 0",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <h2
            style={{
              fontFamily: "Poppins, sans-serif",
              fontWeight: 300,
              fontSize: "clamp(36px, 5.5vw, 64px)",
              lineHeight: 1.05,
              color: "#fff",
              margin: 0,
              letterSpacing: -1,
              maxWidth: 680,
            }}
          >
            The compiler produces the evidence.
            <br />
            You inspect every transformation.
            <br />
            Every generated artifact stays
            <br />
            traceable and reproducible.
          </h2>
          <div style={{ paddingTop: 8, flexShrink: 0 }}>
            <BracketTag muted>[ WHY PIXELCRAFT ]</BracketTag>
          </div>
        </div>
        {/* Plus grid decoration at bottom */}
        <div
          className="plus-grid"
          style={{ height: 120, marginTop: 64, width: "100%" }}
        />
      </section>

      {/* ── TALENT SEARCH (dark) ─────────────────────────────── */}
      <section style={{ background: "#000F2E" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div className="product-row">
            {/* Left: label + heading */}
            <div style={{ flex: "0 0 280px" }}>
              <span
                style={{
                  display: "inline-block",
                  background: "#0043CA",
                  color: "#fff",
                  fontFamily: "'Courier New', monospace",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  padding: "5px 12px",
                  marginBottom: 16,
                }}
              >
                [ FLAGSHIP ]
              </span>
              <h3
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 300,
                  fontSize: "clamp(28px, 3.5vw, 40px)",
                  lineHeight: 1.1,
                  color: "#fff",
                  margin: 0,
                  letterSpacing: -0.5,
                }}
              >
                Origin Inspector
              </h3>
            </div>

            {/* Center: globe on dot grid */}
            <div
              className="dot-grid"
              style={{
                flex: "0 0 320px",
                height: 320,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 48px",
                backgroundImage:
                  "radial-gradient(circle, rgba(255,255,255,0.12) 1.2px, transparent 1.2px)",
                backgroundSize: "14px 14px",
              }}
            >
              <GlobeIllustration />
            </div>

            {/* Right: description */}
            <div style={{ flex: 1 }}>
              <p
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 300,
                  fontSize: 18,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.85)",
                  margin: "0 0 20px",
                }}
              >
                Select any token, tree node, instruction, or draw command and
                trace its origin across the complete compiler pipeline.
              </p>
              <div className="pipeline">
                {["TOKEN", "AST", "PCASM", "RUNTIME"].map(
                  (step, i, arr) => (
                    <span
                      key={step}
                      style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <span className="chip-dark">{step}</span>
                      {i < arr.length - 1 && (
                        <span className="chip-arrow">→</span>
                      )}
                    </span>
                  ),
                )}
              </div>
              <div style={{ marginTop: 16 }}>
                <BracketTag muted>[ END-TO-END TRACEABILITY ]</BracketTag>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAIRNESS AUDIT (dark) ────────────────────────────── */}
      <section style={{ background: "#000F2E" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            className="product-row"
            style={{ borderLeft: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Left: label + heading */}
            <div style={{ flex: "0 0 280px" }}>
              <div style={{ marginBottom: 16 }}>
                <BracketTag muted>[ EXECUTION SAFEGUARD ]</BracketTag>
              </div>
              <h3
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 300,
                  fontSize: "clamp(28px, 3.5vw, 40px)",
                  lineHeight: 1.1,
                  color: "#fff",
                  margin: 0,
                  letterSpacing: -0.5,
                }}
              >
                Runtime Isolation
              </h3>
            </div>

            {/* Center: compass on dot grid */}
            <div
              style={{
                flex: "0 0 320px",
                height: 320,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 48px",
                backgroundImage:
                  "radial-gradient(circle, rgba(255,255,255,0.12) 1.2px, transparent 1.2px)",
                backgroundSize: "14px 14px",
              }}
            >
              <CompassIllustration />
            </div>

            {/* Right: description */}
            <div style={{ flex: 1 }}>
              <p
                style={{
                  fontFamily: "Poppins, sans-serif",
                  fontWeight: 300,
                  fontSize: 18,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.85)",
                  margin: "0 0 20px",
                }}
              >
                Assembly-derived JavaScript runs in an isolated worker with
                bounded output, draw commands, ticks, and trace data.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["VERIFY", "ISOLATE", "TRACE", "REVIEW"].map((tag) => (
                  <span key={tag} className="chip-dark">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PARSING (white) ──────────────────────────────────── */}
      <section style={{ background: "#fff", borderTop: "3px solid #000F2E" }}>
        <div
          style={{ maxWidth: 1200, margin: "0 auto", padding: "80px 32px 0" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <h2
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: "clamp(32px, 5vw, 56px)",
                lineHeight: 1.1,
                color: "#000F2E",
                margin: 0,
                letterSpacing: -0.8,
                maxWidth: 620,
              }}
            >
              Better understanding starts
              <br />
              with faithful compilation.
            </h2>
            <div style={{ paddingTop: 8, flexShrink: 0 }}>
              <BracketTag>[ PARSING ]</BracketTag>
            </div>
          </div>
          <div className="dot-grid" style={{ height: 40, marginBottom: 32 }} />
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "flex-end",
              marginBottom: 0,
            }}
          >
            <p
              style={{
                fontFamily: "Poppins, sans-serif",
                fontWeight: 300,
                fontSize: 18,
                lineHeight: 1.55,
                color: "#000F2E",
                margin: 0,
                maxWidth: 440,
              }}
            >
              PixelCraft preserves source spans, exposes each intermediate
              representation, and makes every compiler gate available for
              inspection.
            </p>
          </div>
        </div>

        {/* Three format cards */}
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            borderTop: "1px solid #E5E7EB",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            marginTop: 48,
          }}
        >
          {[
            {
              tag: "PARSE",
              body: "Scan source with a real DFA and keyword trie, preserving every token kind, lexeme, line, column, and source span.",
            },
            {
              tag: "ANALYZE",
              body: "Build concrete and abstract syntax trees, resolve symbols, check types, and stop cleanly when a gate fails.",
            },
            {
              tag: "VERIFY",
              body: "Generate typed TAC, PCASM, and assembly-derived JavaScript with deterministic artifacts that remain linked to source.",
            },
          ].map((card) => (
            <div key={card.tag} className="parse-card">
              <span className="parse-tag">{card.tag}</span>
              <p
                style={{
                  fontFamily: "Instrument Sans, sans-serif",
                  fontSize: 15,
                  lineHeight: 1.65,
                  color: "#374151",
                  margin: 0,
                }}
              >
                {card.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer style={{ background: "#fff", borderTop: "3px solid #000F2E" }}>
        {/* Link columns */}
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              borderBottom: "1px solid #E5E7EB",
            }}
          >
            {[
              {
                section: "COMPILER",
                links: ["Lexical", "Syntax", "Semantic", "ICG"],
              },
              {
                section: "TARGET",
                links: ["Optimize", "Registers", "PCASM", "JavaScript"],
              },
              {
                section: "LEARN",
                links: ["Reference", "Grammar lab", "Viva bank"],
              },
              {
                section: "EXECUTION",
                links: ["VM trace", "Canvas", "Export HTML"],
              },
            ].map((col) => (
              <div
                key={col.section}
                style={{
                  padding: "48px 32px",
                  borderRight: "1px solid #E5E7EB",
                }}
              >
                <div style={{ marginBottom: 20 }}>
                  <BracketTag blue>[ {col.section} ]</BracketTag>
                </div>
                {col.links.map((link) => (
                  <a key={link} href="#" className="footer-link">
                    {link}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="dot-grid"
          style={{ borderTop: "1px solid #E5E7EB", padding: "20px 32px" }}
        >
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <BracketTag>[ PIXELCRAFT © 2026 ]</BracketTag>

            <BracketTag>[ SOURCE • ASSEMBLY • CANVAS ]</BracketTag>

            <BracketTag>
              [ OFFLINE • TRACEABLE • DETERMINISTIC ]
            </BracketTag>
          </div>
        </div>
      </footer>
    </div>
  )
}

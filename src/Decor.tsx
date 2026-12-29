/* Decorative illustrations. All are aria-hidden: they carry no meaning. */
type P = { className?: string; style?: React.CSSProperties };

const svgProps = { "aria-hidden": true, focusable: false } as const;

export function Sparkle({ className = "", style }: P) {
  return (
    <svg
      className={`decor sparkle ${className}`}
      style={style}
      viewBox="0 0 40 40"
      {...svgProps}
    >
      <path
        d="M20 2c1.6 9.6 8.4 16.4 18 18-9.6 1.6-16.4 8.4-18 18-1.6-9.6-8.4-16.4-18-18C11.6 18.4 18.4 11.6 20 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Cloud({ className = "", style }: P) {
  return (
    <svg
      className={`decor cloud ${className}`}
      style={style}
      viewBox="0 0 120 64"
      {...svgProps}
    >
      <path
        d="M24 60C10 60 4 52 4 44s7-15 17-15c1-13 11-23 25-23 10 0 18 5 23 13 3-2 7-3 11-3 12 0 21 9 21 20 0 1 0 2-.2 3C109 40 116 46 116 52c0 5-4 8-9 8H24Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Flower({ className = "", style }: P) {
  return (
    <svg
      className={`decor flower ${className}`}
      style={style}
      viewBox="0 0 48 48"
      {...svgProps}
    >
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse
          key={r}
          cx="24"
          cy="12"
          rx="8"
          ry="11"
          fill="currentColor"
          transform={`rotate(${r} 24 24)`}
        />
      ))}
      <circle cx="24" cy="24" r="6.5" fill="#ffd84d" />
    </svg>
  );
}

export function Crescent({ className = "", style }: P) {
  return (
    <svg
      className={`decor crescent ${className}`}
      style={style}
      viewBox="0 0 64 64"
      {...svgProps}
    >
      <path d="M41 4a28 28 0 1 0 19 44A24 24 0 0 1 41 4Z" fill="currentColor" />
    </svg>
  );
}

/* ---------- Section boundaries ---------- */

function pines() {
  let d = "M0 120V86";
  let x = 0;
  let i = 0;
  while (x < 1440) {
    const w = 34 + ((i * 17) % 22);
    const h = 40 + ((i * 29) % 46);
    d += `L${x + w / 2} ${96 - h}L${x + w} 86`;
    x += w - 6;
    i++;
  }
  return d + "V120Z";
}
function cloudRow() {
  const parts: string[] = [];
  let x = -20;
  let i = 0;
  while (x < 1480) {
    const r = 34 + ((i * 23) % 30);
    parts.push(`M${x} 120a${r} ${r} 0 0 1 ${r * 2} 0Z`);
    x += r * 1.45;
    i++;
  }
  return parts.join("") + "M0 104H1440V120H0Z";
}
function planting() {
  let d = "M0 120V92";
  for (let x = 0; x <= 1440; x += 12) {
    const h = 10 + ((x * 7) % 26);
    d += `L${x + 4} ${92 - h}L${x + 8} 92`;
  }
  return d + "L1440 92V120Z";
}

const DIVIDERS: Record<string, string> = {
  hills:
    "M0 120V78C110 40 230 26 360 50s250 60 400 34 270-70 430-56 200 40 250 30V120Z",
  treeline: pines(),
  clouds: cloudRow(),
  planting: planting(),
  dunes: "M0 120V60c180 50 340 50 520 10s360-40 520 0 280 30 400 10V120Z",
};

/** A silhouette drawn in the colour of the section it sits on top of. */
export function Divider({ kind }: { kind: keyof typeof DIVIDERS }) {
  return (
    <div className={`divider divider-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" focusable="false">
        {kind === "planting" &&
          [80, 260, 470, 690, 900, 1110, 1330].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={62 + (i % 3) * 8}
              r="7"
              className={`bloom bloom-${i % 3}`}
            />
          ))}
        <path d={DIVIDERS[kind]} />
      </svg>
    </div>
  );
}

/* ---------- Opening landscape layers ---------- */

export function HillsFar() {
  return (
    <svg
      className="hills hills-far"
      viewBox="0 0 1440 320"
      preserveAspectRatio="none"
      {...svgProps}
    >
      <path d="M0 320V150C120 90 220 70 340 110s200 60 320 0 220-120 360-90 230 110 320 100 80-40 100-50V320Z" />
    </svg>
  );
}
export function HillsMid() {
  return (
    <svg
      className="hills hills-mid"
      viewBox="0 0 1440 260"
      preserveAspectRatio="none"
      {...svgProps}
    >
      <path d="M0 260V120c140-60 300-70 440-20s260 70 420 20 300-90 420-50 120 40 160 30V260Z" />
    </svg>
  );
}
export function HillsNear() {
  const trees = [70, 150, 1260, 1340, 1395];
  return (
    <svg
      className="hills hills-near"
      viewBox="0 0 1440 200"
      preserveAspectRatio="none"
      {...svgProps}
    >
      {trees.map((x, i) => (
        <path
          key={x}
          className="tree"
          d={`M${x} ${130 - (i % 2) * 20}l-26 70h52Z`}
        />
      ))}
      <path d="M0 200V110c200-50 420-60 640-20s460 50 800-30V200Z" />
    </svg>
  );
}

/** A dotted, looping trail line. */
export function Trail({ className = "" }: P) {
  return (
    <svg
      className={`decor trail ${className}`}
      viewBox="0 0 600 120"
      preserveAspectRatio="none"
      {...svgProps}
    >
      <path
        d="M4 90C80 20 150 20 190 60s90 50 140 10 110-60 160-20 70 50 106 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="2 14"
      />
    </svg>
  );
}

/* Foreground planting for the hero: broad leaves, ferns, tea bushes and
   flowers framing the bottom corners. Mirrored for the right side. */
export function HeroFoliage({ side }: { side: "left" | "right" }) {
  const leaf = "M0 0C-26-34-30-92 0-150 30-92 26-34 0 0Z";
  const vein =
    "M0 -4V-140M0-40-14-58M0-70-16-90M0-100-12-116M0-40 14-58M0-70 16-90M0-100 12-116";
  const fern = Array.from({ length: 9 }, (_, i) => {
    const y = -18 - i * 16;
    const w = 34 - i * 3.2;
    return `M0 ${y}c${-w * 0.4} -6 ${-w * 0.8} -4 ${-w} 4M0 ${y}c${w * 0.4} -6 ${w * 0.8} -4 ${w} 4`;
  }).join("");
  const box = {
    viewBox: "0 0 520 340",
    preserveAspectRatio: "xMinYMax meet",
    ...svgProps,
  } as const;
  // [class, base x, base y, rotation, content]: each leaf is its own layer,
  // turned about its base by the compositor (no repaint of the planting)
  const sways: [string, number, number, number, React.ReactNode][] = [
    [
      "sw-1",
      70,
      330,
      -28,
      <>
        <path d={leaf} className="fol-leaf-a" transform="scale(1.25)" />
        <path d={vein} className="fol-vein" transform="scale(1.25)" />
      </>,
    ],
    [
      "sw-2",
      150,
      336,
      -6,
      <>
        <path d={leaf} className="fol-leaf-b" transform="scale(1.05 1.15)" />
        <path d={vein} className="fol-vein" transform="scale(1.05 1.15)" />
      </>,
    ],
    [
      "sw-3",
      240,
      340,
      18,
      <path d={`M0 0V-170${fern}`} className="fol-fern" />,
    ],
    [
      "sw-4",
      20,
      340,
      -52,
      <path d={`M0 0V-150${fern}`} className="fol-fern" />,
    ],
    [
      "sw-2",
      300,
      338,
      30,
      <>
        <path d={leaf} className="fol-leaf-a" transform="scale(.8)" />
        <path d={vein} className="fol-vein" transform="scale(.8)" />
      </>,
    ],
  ];
  return (
    <span className={`hero-foliage foliage-${side}`} aria-hidden="true">
      <svg {...box}>
        <g className="fol-back">
          <ellipse cx="120" cy="330" rx="170" ry="70" className="fol-bush" />
          <ellipse
            cx="330"
            cy="345"
            rx="150"
            ry="52"
            className="fol-bush fol-bush-2"
          />
        </g>
      </svg>
      {sways.map(([c, x, y, r, content], i) => (
        // the span turns, not the svg: Chrome composites only HTML elements
        <span
          key={i}
          className={`sway ${c}`}
          style={{ "--ox": x, "--oy": y } as React.CSSProperties}
        >
          <svg {...box}>
            <g transform={`translate(${x} ${y}) rotate(${r})`}>{content}</g>
          </svg>
        </span>
      ))}
      <svg {...box}>
        {[
          [110, 262, 1, "fol-flower"],
          [196, 286, 0.8, "fol-flower-2"],
          [262, 300, 0.7, "fol-flower"],
          [56, 296, 0.75, "fol-flower-2"],
          [360, 312, 0.6, "fol-flower"],
        ].map(([x, y, sc, c], i) => (
          <g
            key={i}
            className={`fol-bloom ${c}`}
            transform={`translate(${x} ${y}) scale(${sc})`}
          >
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse
                key={r}
                cx="0"
                cy="-13"
                rx="9"
                ry="12"
                transform={`rotate(${r})`}
              />
            ))}
            <circle r="7" className="fol-heart" />
          </g>
        ))}
      </svg>
    </span>
  );
}

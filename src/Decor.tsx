/* Decorative illustrations. All are aria-hidden: they carry no meaning. */

const svgProps = { "aria-hidden": true, focusable: false } as const;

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

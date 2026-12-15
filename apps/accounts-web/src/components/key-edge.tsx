// The one signature element: the cut edge of a key blade, drawn in brass.
// Depths are fixed (not random) so server and client render the same path.
const CUT_DEPTHS = [3, 1, 4, 2, 5, 1, 3, 4, 2, 5, 3, 1];

const WIDTH = 480;
const HEIGHT = 64;
const BASE = 14; // y of the blade's top edge
const STEP = 8; // depth per level
const SEGMENT = WIDTH / (CUT_DEPTHS.length + 1);

function bladePath(): string {
  const points: Array<[number, number]> = [[0, BASE]];
  let x = 0;
  for (const depth of CUT_DEPTHS) {
    const cutY = BASE + depth * STEP;
    const flank = SEGMENT * 0.3;
    // down the flank, flat valley, back up: the profile of a pin-tumbler key cut
    points.push([x + flank, cutY], [x + SEGMENT - flank, cutY], [x + SEGMENT, BASE]);
    x += SEGMENT;
  }
  points.push([WIDTH, BASE]);
  return `M ${points.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join(" L ")}`;
}

const BLADE = bladePath();

export function KeyEdge({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" className={className}>
      <path
        d={BLADE}
        // pathLength=1 lets the CSS draw-in animation use 0→1 regardless of the drawn size
        pathLength={1}
        fill="none"
        stroke="var(--brass)"
        strokeWidth={2.5}
        strokeLinejoin="round"
        // no vector-effect="non-scaling-stroke" here: it makes browsers ignore pathLength,
        // which turns the 0→1 dash animation into 1px dots and the line vanishes
        className="key-edge-path"
        style={{ ["--edge-length" as string]: 1 }}
      />
    </svg>
  );
}

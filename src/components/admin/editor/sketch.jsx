const LOOKS = {
  p: { fill: "var(--a-brand)", opacity: 0.28, rx: 1.5 }, h: { fill: "var(--a-ink)", opacity: 0.8, rx: 1 }, t: { fill: "var(--a-ink)", opacity: 0.25, rx: 0.5 },
  b: { fill: "var(--a-brand)", rx: 2 }, o: { fill: "none", stroke: "var(--a-edge)", strokeWidth: 0.8, rx: 1.5 }, a: { fill: "#f2b705", rx: 1.5 }, d: { fill: "var(--a-edge)", rx: 1 },
};

/** A small drawing of a section. See `ABOUT` for how one is written down. */
export function Sketch({ draw }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 32" className="ed-sketch">
      {draw.split(" ").map((shape, i) => {
        const [x, y, width, height] = shape.slice(1).split(",").map(Number);
        return <rect key={i} {...LOOKS[shape[0]]} {...{ x, y, width, height }} />;
      })}
    </svg>
  );
}

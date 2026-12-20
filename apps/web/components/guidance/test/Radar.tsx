import { RIASEC } from "@finders/shared";

const SIZE = 360;
const MID = SIZE / 2;
const R = 112;
const at = (i: number, share: number) => {
  const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
  return [MID + Math.cos(angle) * R * share, MID + Math.sin(angle) * R * share] as const;
};
const ring = (share: number) => Array.from({ length: 6 }, (_, i) => at(i, share).join(",")).join(" ");

/** The six interests as a shape. `values` are percentiles, 0 to 100, in RIASEC order. */
export function Radar({ values, className }: { values: number[]; className?: string }) {
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={className} role="img" aria-label={RIASEC.map((t, i) => `${t.name} ${values[i]} of 100`).join(", ")}>
      {[1, 0.75, 0.5, 0.25].map((s) => (
        <polygon key={s} points={ring(s)} className={s === 1 ? "fill-card stroke-border" : "fill-none stroke-border"} strokeWidth={1} />
      ))}
      {RIASEC.map((t, i) => {
        const [x, y] = at(i, 1);
        return <line key={t.id} x1={MID} y1={MID} x2={x} y2={y} className="stroke-border" strokeWidth={1} />;
      })}
      <g className="radar-shape" style={{ transformOrigin: "center" }}>
        <polygon points={values.map((v, i) => at(i, Math.max(v, 4) / 100).join(",")).join(" ")} className="fill-primary/20 stroke-primary" strokeWidth={2.5} strokeLinejoin="round" />
        {RIASEC.map((t, i) => {
          const [x, y] = at(i, Math.max(values[i], 4) / 100);
          return <circle key={t.id} cx={x} cy={y} r={5.5} fill={t.color} className="stroke-card" strokeWidth={2} />;
        })}
      </g>
      {RIASEC.map((t, i) => {
        const [x, y] = at(i, 1.24);
        return (
          <text key={t.id} x={x} y={y} textAnchor={Math.abs(x - MID) < 4 ? "middle" : x > MID ? "start" : "end"} dx={Math.abs(x - MID) < 4 ? 0 : x > MID ? -14 : 14} className="fill-foreground text-[13px] font-semibold">
            {t.name}
            <tspan x={x} dx={Math.abs(x - MID) < 4 ? 0 : x > MID ? -14 : 14} dy={16} className="fill-muted-foreground text-[12px] font-normal">
              {values[i]}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

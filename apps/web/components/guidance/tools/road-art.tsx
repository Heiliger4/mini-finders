"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** The drawings on a career road: the land of each stage, and what you ride. All plain SVG. */

type At = { x: number; y: number; s?: number };
/** Every drawing stands on the point 0,0. */
const put = (draw: ReactNode) => function Prop({ x, y, s = 1 }: At) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><g className="road-pop" style={{ animationDelay: `${Math.max(0, x) * 2.2}ms` }}>{draw}</g></g>;
};
const shade = <ellipse cx="4" cy="0" rx="20" ry="5" fill="#0b1c33" opacity="0.13" />;

const Tree = put(<>{shade}<g className="road-sway"><path d="M-3 0h6v-18h-6z" fill="#7a5232" /><circle cy="-32" r="19" fill="#3f9a5a" /><path d="M0-51a19 19 0 0 1 0 38 26 26 0 0 0 0-38" fill="#2f7f49" /></g></>);
const Pine = put(<>{shade}<path d="M-3 0h6v-12h-6z" fill="#6b472b" /><path d="M0-66 17-34H9L23-10h-46L-9-34h-8z" fill="#2c7a5b" /><path d="M0-66 17-34H9L23-10H0z" fill="#1f6048" /></>);
const SnowPine = put(<>{shade}<path d="M-3 0h6v-12h-6z" fill="#6b472b" /><path d="M0-66 17-34H9L23-10h-46L-9-34h-8z" fill="#3b7d86" /><path d="M0-66 10-47 4-50 0-45-5-50-10-47zM-17-34h8l-6 10zM17-34H9l6 10z" fill="#fff" /></>);
const Palm = put(<>{shade}<g className="road-sway"><path d="M-3 0C0-18 0-32 7-46l5 2C5-30 5-16 4 0z" fill="#a9743f" /><path d="M9-46c-10-14-26-12-32 0 12-5 22-4 32 0 0-14 12-22 26-14-8 2-18 6-26 14 12-6 24 0 26 14-8-8-16-13-26-14-2 6-10 14-22 16 4-9 12-15 22-16" fill="#2f9a63" /></g></>);
const Cactus = put(<>{shade}<path d="M-6 0v-48a6 6 0 0 1 12 0v22h7v-12a5 5 0 0 1 10 0v15a7 7 0 0 1-7 7H6V0zM-6-14h-9a7 7 0 0 1-7-7v-9a5 5 0 0 1 10 0v6h6z" fill="#3d9365" /></>);
const Rock = put(<>{shade}<path d="m-20 0 6-15 14-6 13 7 7 14z" fill="#94a3b8" /><path d="m0-21 13 7 7 14H5z" fill="#73849b" /></>);
const House = put(<>{shade}<path d="M-24 0v-26h48V0z" fill="#fff4e0" /><path d="M6 0v-26h18V0z" fill="#ecd9ba" /><path d="M-30-24 0-50l30 26z" fill="#d2543c" /><path d="M0-50l30 26H8z" fill="#b13f2a" /><path d="M-5 0v-15H5V0z" fill="#8a5a36" /><path className="road-lit" d="M-19-20h8v8h-8zM12-20h8v8h-8z" fill="#7fb3dd" /></>);
const Hut = put(<>{shade}<path d="M-20 0v-22h40V0z" fill="#e2b98a" /><path d="M-5 0v-15H5V0z" fill="#6b4527" /><path d="M-30-18 0-52l30 34z" fill="#b98237" /><path d="M0-52l30 34H9z" fill="#9a6a29" /></>);
const Cabin = put(<>{shade}<path d="M-26 0v-24h52V0z" fill="#9b6238" /><path d="M-26-8h52M-26-16h52" stroke="#7e4c29" strokeWidth="2" /><path d="M-33-22 0-48l33 26z" fill="#fff" /><path d="M0-48l33 26H9z" fill="#dbe8f5" /><path className="road-lit" d="M-18-18h10v10h-10z" fill="#ffd66b" /><path d="M6 0v-16h10V0z" fill="#5d371c" /></>);
const Barn = put(<>{shade}<path d="M-30 0v-30l12-16h36l12 16V0z" fill="#c23b32" /><path d="M-34-28-19-49h38l15 21-5 3-13-18h-32l-13 18z" fill="#7c2420" /><path d="M-11 0v-22h22V0z" fill="#fff" /><path d="m-11 0 22-22M-11-22 11 0" stroke="#c23b32" strokeWidth="2.5" /></>);
const Hay = put(<>{shade}<ellipse cy="-11" rx="17" ry="12" fill="#e0ae3f" /><circle cx="10" cy="-11" r="10" fill="#f2cb6c" /><circle cx="10" cy="-11" r="5" fill="none" stroke="#c9962c" strokeWidth="2" /></>);
const Crops = put(<g strokeLinecap="round" strokeWidth="5">{[0, 1, 2, 3].map((n) => <path key={n} d={`M${n * 13 - 30} 0 ${n * 13 - 14}-26`} stroke={n % 2 ? "#6cae4d" : "#e0ae3f"} />)}</g>);
const Windmill = put(<>{shade}<path d="m-11 0 5-54H6l5 54z" fill="#f7efe0" /><path d="M0-54h6l5 54H2z" fill="#dccfb6" /><g transform="translate(0 -54)"><g className="road-spin" fill="#5a6d8c">{[0, 90, 180, 270].map((r) => <path key={r} d="M-2 0v-36h11v28z" transform={`rotate(${r})`} />)}</g><circle r="4" fill="#26324d" /></g></>);
const Peak = put(<><path d="M-62 0 0-98 62 0z" fill="#7d8fae" /><path d="M0-98 62 0H10l-14-46z" fill="#5f7192" /><path d="m0-98 22 35-9-4-8 10-8-9-10 8-8-7z" fill="#fff" /></>);
const Mesa = put(<><path d="m-52 0 10-52h64l6 16h14L52 0z" fill="#d9824a" /><path d="M22-52h-20l8 52h42L42-36H28z" fill="#bd6632" /><path d="M-46-30h70M-49-14h96" stroke="#a9551f" strokeOpacity="0.45" strokeWidth="3" /></>);
const Tent = put(<>{shade}<path d="M-30 0-2-40 26 0z" fill="#f0a93b" /><path d="M-2-40 34-8 26 0z" fill="#cc7f1a" /><path d="M-11 0-2-22 7 0z" fill="#5d3a12" /></>);
const Boat = put(<g className="road-bob"><path d="M-2-6v-42l24 36H2z" fill="#fff" /><path d="M-5-10v-30L-20-10z" fill="#f0a93b" /><path d="M-26-7h54l-9 13h-36z" fill="#b4481a" /></g>);
const Block = ({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: string }) => (
  <g transform={`translate(${x} ${y})`}><g className="road-pop" style={{ animationDelay: `${x * 2.2}ms` }}>
    <path d={`M0 0v${-h}h${w}V0z`} fill={c} /><path d={`M${w * 0.68} 0v${-h}H${w}V0z`} fill="#0b1c33" opacity="0.2" />
    {Array.from({ length: Math.floor((h - 12) / 15) }, (_, r) => <path key={r} className="road-lit" d={`M6 ${-h + 9 + r * 15}h7v7H6zM${w * 0.4 + 2} ${-h + 9 + r * 15}h7v7h-7z`} fill="#dcecff" />)}
  </g></g>
);
const Lamp = put(<><path d="M-1.5 0v-40h12v3h-9V0z" fill="#475670" /><circle className="road-lit" cx="10" cy="-35" r="4.5" fill="#ffd66b" /></>);
const Sun = ({ x, y, c = "#f7b93e" }: { x: number; y: number; c?: string }) => <circle cx={x} cy={y} r="20" fill={c} />;

type Land = { ground: string; river?: true; scene: ReactNode; /** Small things beside the road. */ side: ((p: At) => ReactNode)[] };
const LANDS: Land[] = [
  { ground: "#5fb56a", side: [Tree, House, Tree], scene: <><Sun x={300} y={34} /><Tree x={24} y={118} s={0.9} /><House x={92} y={128} s={1.35} /><Hut x={176} y={112} s={1.1} /><Tree x={228} y={130} s={1.2} /><House x={292} y={140} s={1.1} /><Tree x={340} y={122} s={0.8} /></> },
  { ground: "#e8c15a", river: true, side: [Palm, Rock, Palm], scene: <><path d="M20 128C60 84 130 104 180 92s130-20 160 14-10 48-90 46S-10 160 20 128" fill="#4aa7dc" /><path d="M70 126q9-7 18 0t18 0M212 134q9-7 18 0t18 0M262 112q9-7 18 0t18 0" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" /><Boat x={168} y={126} s={1.25} /><Palm x={36} y={102} s={1.25} /><Palm x={318} y={92} s={1.1} /><Boat x={272} y={132} s={0.6} /></> },
  { ground: "#2f9a78", side: [Pine, Pine, Rock], scene: <><Pine x={36} y={112} s={1.1} /><Pine x={96} y={98} s={1.3} /><Pine x={160} y={112} s={1.5} /><Pine x={226} y={98} s={1.2} /><Pine x={282} y={112} s={1.5} /><Pine x={336} y={106} s={1} /><Tent x={118} y={146} s={0.95} /><Pine x={206} y={150} s={1.2} /><Rock x={250} y={148} s={0.8} /></> },
  { ground: "#ee9a52", side: [Cactus, Rock, Cactus], scene: <><Sun x={176} y={36} c="#e8622c" /><Mesa x={92} y={118} s={1.25} /><Mesa x={262} y={118} s={1.5} /><Cactus x={36} y={146} s={1.1} /><Tent x={172} y={146} s={1.05} /><Cactus x={226} y={150} s={0.8} /><Cactus x={332} y={148} s={1.2} /></> },
  { ground: "#7c93bd", side: [Rock, Pine, Rock], scene: <><Peak x={82} y={134} s={1.05} /><Peak x={280} y={134} s={1.1} /><Peak x={184} y={138} s={1.35} /><Pine x={40} y={148} s={0.8} /><Pine x={130} y={152} s={0.75} /><Pine x={250} y={152} s={0.85} /><Rock x={314} y={152} s={0.8} /></> },
  { ground: "#d9c23f", side: [Hay, Crops, Tree], scene: <><Windmill x={58} y={134} s={1.35} /><Barn x={164} y={132} s={1.4} /><Crops x={256} y={118} s={1.1} /><Crops x={312} y={118} s={1.1} /><Hay x={236} y={148} s={1.1} /><Hay x={286} y={148} /><Tree x={338} y={144} s={0.9} /></> },
  { ground: "#8cc3e6", side: [SnowPine, Cabin, SnowPine], scene: <><Peak x={290} y={126} s={0.95} /><SnowPine x={34} y={118} s={1.1} /><SnowPine x={88} y={132} s={1.4} /><Cabin x={176} y={140} s={1.4} /><SnowPine x={250} y={146} s={1.2} /><SnowPine x={330} y={146} s={1.3} /></> },
];
const CITY: Land = {
  ground: "#b58be0", side: [Lamp, Tree, Lamp],
  scene: <><Block x={20} y={140} w={44} h={74} c="#7a64c9" /><Block x={68} y={140} w={38} h={112} c="#c75c92" /><Block x={110} y={140} w={52} h={88} c="#3d7fd1" /><Block x={166} y={140} w={42} h={132} c="#6b54b8" /><Block x={212} y={140} w={50} h={98} c="#dd7b52" /><Block x={266} y={140} w={38} h={122} c="#2f8f9d" /><Block x={308} y={140} w={38} h={70} c="#7a64c9" /><Lamp x={92} y={152} /><Lamp x={238} y={152} /><Tree x={164} y={152} s={0.6} /><Tree x={318} y={152} s={0.6} /></>,
};
/** The stage of the job itself: its own building, with its own sign on the roof. */
const workplace = (Icon: LucideIcon, color: string): Land => ({
  ground: color, side: [Tree, Lamp, Tree],
  scene: <><Tree x={32} y={142} s={1.1} /><Block x={60} y={140} w={60} h={58} c="#8093b4" /><Block x={240} y={140} w={64} h={70} c="#8093b4" /><path d="M116 140V62h128v78z" fill="#f6f8fc" /><path d="M210 140V62h34v78z" fill="#d5ddea" />{[0, 1, 2, 3].map((n) => <path key={n} className="road-lit" d={`M${128 + n * 28} 76h18v16h-18zM${128 + n * 28} 100h18v16h-18z`} fill="#9cc3ea" />)}<path d="M168 140v-18h24v18z" fill={color} /><path d="M150 62V50h4v12M206 62V50h4v12" stroke="#475670" strokeWidth="4" /><rect x="138" y="2" width="84" height="50" rx="9" fill={color} stroke="#fff" strokeWidth="4" /><Icon x={163} y={10} width={34} height={34} color="#fff" strokeWidth={2} /><Lamp x={106} y={150} /><Tree x={330} y={146} s={1.1} /></>,
});

export const landOf = (n: number, last: boolean, own: boolean, icon: LucideIcon, color: string): Land => (own ? workplace(icon, color) : last ? CITY : LANDS[n % LANDS.length]);

/** Turns the land's animations on when it comes into view, so each stage grows up as you reach it. */
function useSeen() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.dataset.seen = "yes"; el.classList.toggle("road-rest", !e.isIntersecting); }, { threshold: 0.25 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return ref;
}
const Cloud = ({ y, s, wait }: { y: number; s: number; wait: number }) => <g className="road-cloud" style={{ animationDelay: `${wait}s` }}><path transform={`translate(0 ${y}) scale(${s})`} d="M8 20a10 10 0 0 1 2-20 15 15 0 0 1 28-3 12 12 0 0 1 14 23z" fill="#fff" fillOpacity="0.88" /></g>;
const Bird = ({ y, wait }: { y: number; wait: number }) => <g className="road-bird" style={{ animationDelay: `${wait}s` }}><path d={`M0 ${y}q5-6 9 0q4-6 9 0`} fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" /></g>;

export function Scene({ land, className }: { land: Land; className?: string }) {
  const ref = useSeen();
  return (
    <svg ref={ref} aria-hidden viewBox="0 0 364 164" className={cn("road-art road-scene overflow-visible", className)}>
      <Cloud y={14} s={0.9} wait={-6} /><Cloud y={34} s={0.6} wait={-19} />
      {land.scene}
      <Bird y={18} wait={-3} /><Bird y={30} wait={-4.2} />
    </svg>
  );
}
export function Side({ land, n, className }: { land: Land; n: number; className?: string }) {
  const ref = useSeen();
  const Prop = land.side[n % land.side.length];
  return <svg ref={ref} aria-hidden viewBox="-32 -70 64 76" className={cn("road-art road-scene", className)}><Prop x={0} y={0} /></svg>;
}

/** Seen from above, driving up. */
const wheels = (x: number, a: number, b: number) => <path d={`M${-x} ${a}v9M${x} ${a}v9M${-x} ${b}v9M${x} ${b}v9`} stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />;
export const RIDES: { id: string; label: string; art: ReactNode }[] = [
  { id: "car", label: "Car", art: <>{wheels(11, -14, 7)}<rect x="-12" y="-23" width="24" height="46" rx="9" fill="#e5383b" /><path d="M-8-9q8-6 16 0l-2 7H-6zM-6 12H6l2 5q-8 4-16 0z" fill="#c9e6ff" /><rect x="-7" y="-2" width="14" height="14" rx="3" fill="#ff6b6d" /><path d="M-8-21h4M4-21h4" stroke="#fff3b0" strokeWidth="3" strokeLinecap="round" /></> },
  { id: "bus", label: "Bus", art: <>{wheels(12, -20, 12)}<rect x="-13" y="-29" width="26" height="58" rx="6" fill="#f5b301" /><path d="M-9-25H9v7H-9z" fill="#c9e6ff" /><rect x="-8" y="-13" width="16" height="12" rx="2" fill="#ffd45c" /><rect x="-8" y="4" width="16" height="17" rx="2" fill="#ffd45c" /></> },
  { id: "moto", label: "Motorbike", art: <><path d="M0-24v11M0 11v13" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" /><path d="M-12-9Q0-17 12-9" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" /><rect x="-5" y="-13" width="10" height="29" rx="5" fill="#12a594" /><ellipse cy="4" rx="11" ry="7" fill="#f97316" /><circle cy="1" r="6.5" fill="#fff" /><path d="M-5-2q5-5 10 0" stroke="#0f172a" strokeWidth="3" fill="none" /></> },
  { id: "tuk", label: "Tuk-tuk", art: <><path d="M0-24v7M-12 8v9M12 8v9" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" /><path d="M-6-20Q0-25 6-20l7 14v22q0 5-5 5H-8q-5 0-5-5V-6z" fill="#15a34a" /><path d="m-6-14 2-2h8l2 2 3 7H-9z" fill="#c9e6ff" /><rect x="-9" y="-4" width="18" height="21" rx="3" fill="#fff" /><path d="M-9 4H9" stroke="#15a34a" strokeWidth="3" /></> },
];
export const RideArt = ({ id }: { id: string }) => (RIDES.find((r) => r.id === id) ?? RIDES[0]).art;

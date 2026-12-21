import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The things that stand in the 3D world of a career road. Each is one shape with its colours painted on, so a
 * hundred trees cost one draw. One unit is one pixel of the page, z is up, and the front looks to -y.
 */
type Part = BufferGeometry;

function paint(g: BufferGeometry, color: string): Part {
  const part = g.index ? g.toNonIndexed() : g;
  part.deleteAttribute("uv");
  const c = new Color(color);
  const count = part.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
  part.setAttribute("color", new BufferAttribute(colors, 3));
  return part;
}
const box = (c: string, w: number, d: number, h: number, x = 0, y = 0, z = 0, turn = 0) => paint(new BoxGeometry(w, d, h).translate(0, 0, h / 2).rotateZ(turn).translate(x, y, z), c);
const soft = (c: string, w: number, d: number, h: number, r: number, x = 0, y = 0, z = 0) => paint(new RoundedBoxGeometry(w, d, h, 3, r).translate(x, y, z + h / 2), c);
const cyl = (c: string, top: number, foot: number, h: number, x = 0, y = 0, z = 0, sides = 9) => paint(new CylinderGeometry(top, foot, h, sides).rotateX(Math.PI / 2).translate(x, y, z + h / 2), c);
const ball = (c: string, r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, detail = 1) => paint(new IcosahedronGeometry(r, detail).scale(sx, sy, sz).translate(x, y, z), c);
/** A leaning stick from one point to another. */
function stick(c: string, r: number, [ax, ay, az]: number[], [bx, by, bz]: number[]) {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
  const long = Math.hypot(dx, dy, dz);
  return paint(new CylinderGeometry(r * 0.8, r, long, 6).rotateX(Math.PI / 2).rotateY(Math.acos(dz / long)).rotateZ(Math.atan2(dy, dx)).translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), c);
}
function roof(c: string, w: number, d: number, h: number, x = 0, y = 0, z = 0) {
  const [a, b, e] = [w / 2, d / 2, h];
  const p = [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0], [-a, 0, e], [a, 0, e]];
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute([0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 3, 0, 4, 1, 2, 5].flatMap((n) => p[n]), 3));
  g.computeVertexNormals();
  return paint(g.translate(x, y, z), c);
}

/** `glow` is what shines at night: windows and lamps. `r` and `h` are the room it needs. */
type Shape = { parts: Part[]; glow?: Part[]; r: number; h: number; /** Moves in the wind. */ wind?: true };
const LIGHT = "#bfe0ff";

const windows = (w: number, front: number, z: number, h: number, across: number, up: number, size = 6) =>
  Array.from({ length: across * up }, (_, n) => box(LIGHT, size, 1.4, size * 1.25, ((n % across) - (across - 1) / 2) * (w / across), front, z + Math.floor(n / across) * (h / up)));
const tower = (c: string, top: string, w: number, h: number): Shape => ({
  parts: [box(c, w, w * 0.8, h), box(top, w + 4, w * 0.8 + 4, 5, 0, 0, h), box("#8fa0ba", w * 0.35, w * 0.3, 9, -w * 0.15, 2, h + 5), cyl("#64748b", 0.8, 0.8, 16, w * 0.28, 0, h + 5)],
  glow: windows(w - 4, -w * 0.4 - 0.4, 9, h - 10, 3, Math.floor(h / 17)), r: w * 0.72, h: h + 20,
});
const pine = (dark: string, light: string): Shape => ({ parts: [cyl("#7a5232", 3, 4, 12), cyl(dark, 5, 21, 26, 0, 0, 10), cyl(light, 3, 16, 24, 0, 0, 26), cyl(dark, 0.5, 11, 22, 0, 0, 42)], r: 20, h: 64, wind: true });
const peak = (c: string, dark: string, s: number, snow = true): Shape => ({
  parts: [cyl(c, 0, 62 * s, 120 * s, 0, 0, 0, 6), cyl(dark, 0, 40 * s, 70 * s, 42 * s, -12 * s, 0, 5), cyl(dark, 0, 34 * s, 54 * s, -44 * s, -10 * s, 0, 5), ...(snow ? [cyl("#ffffff", 0, 22.5 * s, 43 * s, 0, 0, 78 * s, 6), cyl("#ffffff", 0, 13 * s, 22 * s, 42 * s, -12 * s, 49 * s, 5)] : [])],
  r: 70 * s, h: 120 * s,
});
const beast = (body: string, head: string, spot?: string): Shape => ({
  parts: [ball(body, 11, 0, 0, 13, 1.35, 0.95, 0.9), ball(head, 5.5, 15, -2, 18), ...[[-8, -5], [8, -5], [-8, 5], [8, 5]].map(([x, y]) => box(head, 3, 3, 8, x, y)), ...(spot ? [ball(spot, 6, -5, -6, 16, 1, 0.8, 0.8), ball(spot, 5, 6, -4, 20)] : [])],
  r: 18, h: 24,
});
const person = (shirt: string, skin: string, hair: string): Shape => ({ parts: [box("#33415c", 7, 4, 9), cyl(shirt, 4, 5, 11, 0, 0, 9), ball(skin, 4.6, 0, 0, 25), ball(hair, 4.8, 0, 1, 26.6, 1, 1, 0.8), stick(shirt, 1.6, [4, 0, 18], [10, -1, 27]), stick(shirt, 1.6, [-4, 0, 18], [-8, -1, 11])], r: 9, h: 32 });

export const SHAPES = {
  tree: { parts: [cyl("#8a5a36", 3.5, 5, 22), ball("#4fae61", 18, 0, 0, 38), ball("#6cc474", 12, -9, -7, 47), ball("#3f9953", 12, 11, 2, 32)], r: 20, h: 60, wind: true },
  roundTree: { parts: [cyl("#8a5a36", 3, 4, 26), ball("#8ac34a", 16, 0, 0, 40, 1, 1, 1.15), ball("#a5d65c", 9, -5, -8, 48)], r: 17, h: 58, wind: true },
  blossom: { parts: [cyl("#7a5232", 3, 4.5, 22), ball("#f9a8c4", 17, 0, 0, 37), ball("#fcc7d9", 11, -9, -6, 46), ball("#ef86ab", 11, 10, 1, 32)], r: 19, h: 58, wind: true },
  bush: { parts: [ball("#57b368", 10, 0, 0, 7, 1.2, 1, 0.9), ball("#74c97c", 7, 9, -4, 6), ball("#469c58", 7, -9, 2, 6)], r: 15, h: 16, wind: true },
  flowers: { parts: [["#ff6b81", -7, 0], ["#ffd23f", 2, -6], ["#ffffff", 8, 3], ["#b388ff", -1, 6]].flatMap(([c, x, y]) => [cyl("#3f9953", 0.7, 0.7, 8, x as number, y as number), ball(c as string, 3, x as number, y as number, 9.5, 1, 1, 0.7, 0)]), r: 11, h: 12, wind: true },
  grass: { parts: [-7, -3, 1, 5, 9].map((x, n) => stick(n % 2 ? "#5fb56a" : "#49a058", 1.1, [x, 0, 0], [x + (n % 2 ? 3 : -3), -1, 11 + (n % 3) * 3])), r: 11, h: 14, wind: true },
  dryGrass: { parts: [-7, -3, 1, 5, 9].map((x, n) => stick(n % 2 ? "#d9a441" : "#c08a2d", 1.1, [x, 0, 0], [x + (n % 2 ? 4 : -4), -1, 10 + (n % 3) * 3])), r: 11, h: 14, wind: true },
  pine: pine("#23785a", "#2f9270"),
  bluePine: pine("#1c6152", "#27806a"),
  snowPine: { parts: [cyl("#7a5232", 3, 4, 12), cyl("#4a9a9a", 5, 21, 20, 0, 0, 10), cyl("#ffffff", 4, 12, 9, 0, 0, 27), cyl("#4a9a9a", 3, 15, 17, 0, 0, 33), cyl("#ffffff", 0.5, 11, 20, 0, 0, 47)], r: 20, h: 67, wind: true },
  mushroom: { parts: [cyl("#fff3dd", 2.6, 3.4, 8), ball("#e5483b", 7.5, 0, 0, 9, 1, 1, 0.7), ball("#ffffff", 1.6, -2, -5, 12), ball("#ffffff", 1.4, 3, -5, 11), cyl("#fff3dd", 1.6, 2, 5, 11, 2), ball("#e5483b", 4.6, 11, 2, 6, 1, 1, 0.7)], r: 12, h: 16 },
  palm: { parts: [stick("#b07b46", 3.6, [0, 0, 0], [5, 0, 26]), stick("#a26f3d", 3, [5, 0, 25], [13, 0, 52]), ...Array.from({ length: 7 }, (_, n) => { const a = (n / 7) * Math.PI * 2; return ball(n % 2 ? "#36b374" : "#279a60", 12, 13 + Math.cos(a) * 14, Math.sin(a) * 14, 50 - (n % 2) * 2, 0.35 + Math.abs(Math.cos(a)), 0.35 + Math.abs(Math.sin(a)), 0.22); }), ball("#7a4b26", 3, 10, -3, 48), ball("#7a4b26", 3, 16, -2, 47)], r: 24, h: 56, wind: true },
  umbrella: { parts: [cyl("#f8fafc", 1, 1, 34), ...Array.from({ length: 8 }, (_, n) => paint(new CylinderGeometry(1, 22, 10, 1, 1, true, (n * Math.PI) / 4, Math.PI / 4).rotateX(Math.PI / 2).translate(0, 0, 34), n % 2 ? "#ffffff" : "#ff5d5d")), box("#ffd23f", 12, 26, 1.5, 22, -8, 0, 0.3)], r: 28, h: 40 },
  shell: { parts: [ball("#ffb59e", 4, 0, 0, 2, 1.2, 1, 0.7), ball("#fff1e0", 3, 9, 4, 1.5, 1, 1, 0.7), ball("#ff8f73", 2.6, -8, 5, 1.5)], r: 11, h: 5 },
  cactus: { parts: [cyl("#3f9f6b", 6, 7, 44), ball("#3f9f6b", 6, 0, 0, 44), stick("#48ad77", 4, [0, 0, 20], [15, 0, 20]), stick("#48ad77", 4, [15, 0, 18], [15, 0, 36]), stick("#358c5d", 3.6, [0, 0, 27], [-13, 0, 27]), stick("#358c5d", 3.6, [-13, 0, 25], [-13, 0, 40]), ball("#ff7aa2", 3.4, 0, -2, 50)], r: 18, h: 50 },
  rock: { parts: [ball("#9aa8bc", 14, 0, 0, 6, 1.2, 0.9, 0.8, 0), ball("#7f8ea6", 9, 14, -3, 4, 1, 1, 0.8, 0)], r: 21, h: 17 },
  redRock: { parts: [ball("#d88750", 14, 0, 0, 6, 1.2, 0.9, 0.85, 0), ball("#bd6a37", 9, 14, -3, 4, 1, 1, 0.8, 0)], r: 21, h: 17 },
  mesa: { parts: [cyl("#c96f3b", 38, 52, 34, 0, 0, 0, 8), cyl("#e39257", 34, 38, 22, 0, 0, 34, 8), cyl("#c96f3b", 30, 34, 16, 0, 0, 56, 8), cyl("#eba56d", 29, 30, 5, 0, 0, 72, 8), cyl("#d88048", 16, 24, 40, 56, -6, 0, 7)], r: 72, h: 78 },
  house: { parts: [box("#fff1da", 54, 40, 30), roof("#dd5a41", 66, 52, 26, 0, 0, 30), box("#a94a36", 8, 8, 22, 17, 6, 38), box("#8a5a36", 11, 2, 18, 0, -20.4), box("#e8cfa6", 58, 44, 3)], glow: [box(LIGHT, 10, 1.4, 10, -17, -20.2, 11), box(LIGHT, 10, 1.4, 10, 17, -20.2, 11)], r: 40, h: 58 },
  blueHouse: { parts: [box("#e3eefc", 46, 38, 34), roof("#3f74c9", 58, 50, 24, 0, 0, 34), box("#5b4334", 10, 2, 18, 8, -19.4), box("#b9cbe4", 50, 42, 3)], glow: [box(LIGHT, 10, 1.4, 10, -12, -19.2, 13), box(LIGHT, 8, 1.4, 8, 8, -19.2, 22)], r: 36, h: 60 },
  hut: { parts: [cyl("#e2b98a", 20, 21, 24, 0, 0, 0, 12), cyl("#c18a3b", 1, 32, 30, 0, 0, 22, 12), box("#6b4527", 10, 2, 17, 0, -21)], r: 32, h: 52 },
  cabin: { parts: [box("#a56a3e", 58, 40, 28), ...[7, 14, 21].map((z) => box("#84502b", 59, 41, 1.2, 0, 0, z)), roof("#f7fbff", 70, 54, 28, 0, 0, 28), box("#6e7b91", 9, 9, 24, -18, 6, 36), box("#5d371c", 12, 2, 18, 10, -20.4)], glow: [box("#ffd98a", 12, 1.4, 11, -14, -20.6, 9)], r: 42, h: 58 },
  barn: { parts: [box("#cf4037", 66, 46, 34), roof("#7f2a26", 76, 56, 28, 0, 0, 34), box("#ffffff", 26, 2, 26, 0, -23.4), box("#cf4037", 22, 2.4, 22, 0, -23.8, 1), stick("#ffffff", 1.4, [-11, -25, 1], [11, -25, 23]), stick("#ffffff", 1.4, [11, -25, 1], [-11, -25, 23]), cyl("#c4cedd", 13, 13, 62, 52, 6, 0, 12), ball("#93a3ba", 13, 52, 6, 62, 1, 1, 0.7)], r: 62, h: 74 },
  hay: { parts: [paint(new CylinderGeometry(12, 12, 22, 12).rotateZ(Math.PI / 2).translate(0, 0, 12), "#e8bd55"), paint(new CylinderGeometry(6, 6, 22.6, 10).rotateZ(Math.PI / 2).translate(0, 0, 12), "#c9962c")], r: 16, h: 24 },
  crops: { parts: Array.from({ length: 12 }, (_, n) => { const [x, y] = [((n % 4) - 1.5) * 13, (Math.floor(n / 4) - 1) * 15]; return [cyl("#6cae4d", 1.2, 1.8, 17, x, y), ball("#f0c24b", 3.4, x, y, 19, 0.8, 0.8, 1.6, 0), ball("#7cc05b", 4, x + 2, y, 8, 1.2, 0.5, 0.6, 0)]; }).flat(), r: 30, h: 24, wind: true },
  sunflower: { parts: [[-9, 0, 24], [3, -4, 30], [12, 4, 22]].flatMap(([x, y, z]) => [cyl("#4d9a48", 1.1, 1.6, z, x, y), paint(new CylinderGeometry(8, 8, 2, 10).rotateX(0.5).translate(x, y - 2, z + 2), "#ffc93c"), paint(new CylinderGeometry(4, 4, 3, 8).rotateX(0.5).translate(x, y - 2.6, z + 2), "#7a4b26")]), r: 20, h: 36, wind: true },
  tent: { parts: [roof("#ffb02e", 46, 44, 32), box("#5d3a12", 1, 16, 14, 23, 0), stick("#c97a12", 1.2, [-23, -22, 0], [-23, 0, 34]), stick("#c97a12", 1.2, [23, -22, 0], [23, 0, 34])], r: 32, h: 34 },
  campfire: { parts: [stick("#7a4b26", 2.6, [-9, -3, 1], [9, 3, 5]), stick("#6b3f1e", 2.6, [-9, 4, 1], [9, -4, 5]), ...Array.from({ length: 7 }, (_, n) => ball("#94a3b8", 3, Math.cos(n * 0.9) * 13, Math.sin(n * 0.9) * 13, 2, 1, 1, 0.8, 0))], glow: [cyl("#ff9d2e", 0, 5, 16, 0, 0, 3, 6), cyl("#ffe066", 0, 3, 10, 0, -2, 3, 6)], r: 16, h: 20 },
  peak: peak("#8496b8", "#6a7c9f", 1),
  smallPeak: peak("#8fa0bf", "#7486a8", 0.5),
  snowman: { parts: [ball("#ffffff", 12, 0, 0, 10), ball("#ffffff", 9, 0, 0, 25), ball("#ffffff", 6.5, 0, 0, 37), cyl("#ff8a3d", 0.2, 1.6, 7, 0, 0, 0, 6).rotateX(Math.PI / 2).translate(0, -5, 37), cyl("#26324d", 5, 5, 8, 0, 0, 42), cyl("#26324d", 8, 8, 1.5, 0, 0, 41.5), box("#e5383b", 15, 14, 3, 0, 0, 30), stick("#7a5232", 1, [8, 0, 26], [19, -2, 33]), stick("#7a5232", 1, [-8, 0, 26], [-19, -2, 32])], r: 17, h: 50 },
  drift: { parts: [ball("#ffffff", 16, 0, 0, 0, 1.6, 1, 0.5), ball("#eaf4ff", 10, 18, -3, 0, 1.3, 1, 0.5)], r: 28, h: 9 },
  lamp: { parts: [cyl("#4b5a75", 1.4, 2.4, 44), stick("#4b5a75", 1.2, [0, 0, 43], [11, -3, 46])], glow: [ball("#fff1b8", 4, 12, -3, 43)], r: 9, h: 48 },
  bench: { parts: [box("#a56a3e", 28, 8, 2.5, 0, 0, 7), box("#a56a3e", 28, 2, 7, 0, 4, 11), box("#4b5a75", 2, 7, 8, -11), box("#4b5a75", 2, 7, 8, 11)], r: 17, h: 18 },
  fence: { parts: [-20, -7, 7, 20].map((x) => box("#f3e4c8", 3, 3, 14, x)).concat([box("#e6d2ad", 46, 2, 2.5, 0, 0, 5), box("#e6d2ad", 46, 2, 2.5, 0, 0, 10)]), r: 24, h: 14 },
  towerA: tower("#7a6bd6", "#6152bd", 38, 92),
  towerB: tower("#ec7a55", "#c95f3d", 44, 66),
  towerC: tower("#3f94c9", "#2d78a8", 36, 122),
  towerD: tower("#d9649b", "#b84a7f", 40, 80),
  shop: { parts: [box("#fdf3e3", 52, 36, 28), ...Array.from({ length: 6 }, (_, n) => box(n % 2 ? "#ffffff" : "#21a179", 52 / 6, 13, 2, (n - 2.5) * (52 / 6), -23, 19)), box("#caa472", 56, 40, 4, 0, 0, 28)], glow: [box(LIGHT, 28, 1.4, 12, -8, -18.2, 5), box(LIGHT, 9, 1.4, 16, 17, -18.2, 1)], r: 36, h: 34 },
  sheep: beast("#ffffff", "#3b4457"),
  cow: beast("#fbf5ec", "#6b4a35", "#3f2d22"),
  walkerA: person("#ff6b4a", "#8d5a3b", "#1f1a17"),
  walkerB: person("#2f9e8f", "#f0c39c", "#5a3a22"),
  walkerC: person("#f5b301", "#c98d62", "#2b1d14"),
} satisfies Record<string, Shape>;
export type ShapeName = keyof typeof SHAPES;

/** Things that move by themselves are not in the list above. */
export const boatParts = () => [paint(new CylinderGeometry(13, 7, 48, 6).rotateZ(Math.PI / 2).scale(1, 1, 0.5).translate(0, 0, 3), "#c2502b"), box("#f3dfbf", 40, 15, 2, 0, 0, 8), cyl("#7a4b26", 1.2, 1.4, 52, 2, 0, 9), ...[[0, "#ffffff", 26], [1, "#ffb02e", -17]].map(([, c, w]) => { const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute([3, -1, 15, 3 + (w as number), -5, 15, 2, 0, 58, 2, 0, 58, 3 + (w as number), -5, 15, 3, -1, 15], 3)); g.computeVertexNormals(); return paint(g, c as string); })];
export const millParts = () => [cyl("#f7ead2", 12, 19, 64, 0, 0, 0, 10), cyl("#c2502b", 1, 16, 18, 0, 0, 64, 10), box("#8a5a36", 11, 2, 18, 0, -18.4), box(LIGHT, 8, 2, 9, 0, -15.6, 34)];
export const bladeParts = () => [0, 1, 2, 3].flatMap((n) => [box("#6b4a35", 3, 2, 46), box("#fffaf0", 13, 1.2, 34, 6, 0, 11)].map((p) => p.rotateY((n * Math.PI) / 2))).concat(paint(new CylinderGeometry(5, 5, 6, 10), "#33415c"));
export const cloudParts = () => [ball("#ffffff", 26, 0, 0, 0, 1.2, 1, 0.7), ball("#ffffff", 19, 28, 5, -2, 1.1, 1, 0.7), ball("#ffffff", 17, -29, 4, -3, 1.1, 1, 0.7), ball("#ffffff", 15, 12, -14, -2, 1.2, 1, 0.7)];
export const balloonParts = () => [ball("#ff6b4a", 24, 0, 0, 58, 1, 1, 1.15, 2), cyl("#ffd23f", 23.6, 23.6, 9, 0, 0, 56, 18), cyl("#ff6b4a", 14, 5, 16, 0, 0, 26), box("#a56a3e", 13, 13, 11, 0, 0, 4), ...[[-6, -6], [6, -6], [-6, 6], [6, 6]].map(([x, y]) => stick("#5d371c", 0.7, [x, y, 14], [x, y, 28]))];
export const wingParts = () => { const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute([0, -3, 0, 0, 4, 0, 14, 2, 1], 3)); g.computeVertexNormals(); return [paint(g, "#3b4a66")]; };
/** The office of the job, with room for its sign on the roof. */
export const officeParts = (color: string): { parts: Part[]; glow: Part[] } => ({
  parts: [box("#f4f7fc", 150, 62, 74), box("#dbe4f1", 156, 68, 5, 0, 0, 74), box("#c6d2e4", 54, 50, 52, -100, 4), box("#aebdd4", 58, 54, 4, -100, 4, 52), box("#c6d2e4", 54, 50, 60, 100, 4), box("#aebdd4", 58, 54, 4, 100, 4, 60), box(color, 40, 16, 4, 0, -36, 26), box(color, 26, 2, 25, 0, -31.4), box("#94a3b8", 60, 24, 2, 0, -42), box("#64748b", 3, 3, 16, -26, 0, 78), box("#64748b", 3, 3, 16, 26, 0, 78)],
  glow: [...windows(144, -31.2, 38, 34, 7, 2, 10), ...windows(48, -21.4, 12, 36, 3, 2, 8).map((g) => g.translate(-100, 0, 0)), ...windows(48, -21.4, 12, 42, 3, 2, 8).map((g) => g.translate(100, 0, 0)), box(LIGHT, 9, 1.4, 16, -40, -31.2, 8), box(LIGHT, 9, 1.4, 16, 40, -31.2, 8)],
});
export const trophyParts = () => [cyl("#8a3b2a", 30, 34, 12, 0, 0, 0, 20), cyl("#b4553d", 22, 24, 12, 0, 0, 12, 20), cyl("#f5b301", 6, 13, 8, 0, 0, 24, 16), cyl("#ffc629", 5, 5, 14, 0, 0, 32, 12), cyl("#ffc629", 25, 9, 30, 0, 0, 44, 20), cyl("#ffe08a", 26, 26, 4, 0, 0, 74, 20), ...[-1, 1].flatMap((s) => [stick("#f5b301", 3, [s * 20, 0, 70], [s * 38, 0, 66]), stick("#f5b301", 3, [s * 38, 0, 67], [s * 34, 0, 52]), stick("#f5b301", 3, [s * 34, 0, 53], [s * 14, 0, 48])])];

/** The van that travels every road. It looks to +y. */
export const vanParts = () => ({
  parts: [
    soft("#f2572f", 32, 60, 17, 5, 0, 0, 5), soft("#fff4e2", 29, 47, 17, 5, 0, -5, 19), box("#1949c8", 32.6, 50, 3, 0, -2, 14),
    box("#26324d", 30, 9, 9, 0, 9, 23), box("#26324d", 30, 9, 9, 0, -4, 23), box("#26324d", 30, 9, 9, 0, -17, 23), paint(new BoxGeometry(24, 2, 13).rotateX(0.5).translate(0, 18.6, 28), "#9ed3f7"),
    box("#7a4b26", 26, 1.6, 2, 0, 12, 37), box("#7a4b26", 26, 1.6, 2, 0, -22, 37), box("#7a4b26", 1.6, 35, 2, -12, -5, 37), box("#7a4b26", 1.6, 35, 2, 12, -5, 37),
    soft("#21a179", 13, 17, 10, 2, -4, 1, 37), soft("#ffc629", 10, 12, 8, 2, 6, -12, 37), soft("#7a5cd6", 9, 11, 6, 2, -6, -15, 37), paint(new CylinderGeometry(3, 3, 20, 8).rotateZ(Math.PI / 2).translate(0, 9, 48), "#ff8fab"),
    box("#dbe4f1", 33, 3, 4, 0, 30, 6), box("#dbe4f1", 33, 3, 4, 0, -30, 6), box("#e5383b", 6, 1.4, 4, -11, -30.4, 14), box("#e5383b", 6, 1.4, 4, 11, -30.4, 14),
  ],
  glow: [cyl("#fff3b0", 3.4, 3.4, 2, 0, 0, 0, 10).rotateX(-Math.PI / 2).translate(-10, 29.4, 14), cyl("#fff3b0", 3.4, 3.4, 2, 0, 0, 0, 10).rotateX(-Math.PI / 2).translate(10, 29.4, 14)],
});
export const wheelParts = () => [paint(new CylinderGeometry(7, 7, 6, 14).rotateZ(Math.PI / 2), "#1b2436"), paint(new CylinderGeometry(3.4, 3.4, 6.6, 8).rotateZ(Math.PI / 2), "#dbe4f1"), box("#94a3b8", 6.8, 1.6, 6.4, 0, 0, -3.2)];

export const join = (parts: BufferGeometry[]) => mergeGeometries(parts)!;

type Scatter = [ShapeName, number][];
/** What grows by itself in each land, and how often. */
export const WILD: Record<string, Scatter> = {
  village: [["tree", 6], ["roundTree", 5], ["blossom", 3], ["bush", 4], ["flowers", 7], ["grass", 9], ["house", 1], ["blueHouse", 1], ["fence", 2], ["sheep", 3], ["walkerA", 1], ["walkerC", 1]],
  coast: [["palm", 7], ["rock", 2], ["umbrella", 2], ["shell", 6], ["dryGrass", 6], ["hut", 1], ["walkerB", 1]],
  forest: [["pine", 11], ["bluePine", 8], ["bush", 4], ["mushroom", 5], ["grass", 7], ["rock", 2], ["tent", 1]],
  desert: [["cactus", 7], ["redRock", 5], ["dryGrass", 9], ["mesa", 1], ["tent", 1], ["walkerC", 1]],
  mountain: [["pine", 6], ["rock", 5], ["smallPeak", 2], ["grass", 6], ["flowers", 4], ["bluePine", 4], ["cabin", 1]],
  farm: [["crops", 6], ["hay", 4], ["sunflower", 4], ["cow", 3], ["roundTree", 3], ["fence", 3], ["dryGrass", 6], ["walkerA", 1]],
  snow: [["snowPine", 12], ["snowman", 1], ["drift", 6], ["rock", 1], ["cabin", 1]],
  work: [["tree", 5], ["lamp", 3], ["bush", 4], ["flowers", 5], ["bench", 2], ["grass", 5], ["walkerA", 2], ["walkerB", 2], ["shop", 1]],
  city: [["towerA", 2], ["towerB", 2], ["towerD", 2], ["shop", 2], ["lamp", 3], ["roundTree", 5], ["bench", 2], ["bush", 3], ["walkerA", 2], ["walkerB", 2], ["walkerC", 2]],
};
/** What stands beside each stage's name: name, across and down the place (0 to 1), and size. */
export const VIEW: Record<string, [ShapeName, number, number, number?][]> = {
  village: [["house", 0.28, 0.6, 1.25], ["blueHouse", 0.62, 0.5, 1.2], ["hut", 0.86, 0.72, 1.1], ["tree", 0.06, 0.55, 1.2], ["blossom", 0.45, 0.45, 1.1], ["roundTree", 0.97, 0.45, 1.2], ["fence", 0.5, 0.86], ["sheep", 0.34, 0.92], ["sheep", 0.66, 0.96], ["walkerA", 0.46, 0.7, 1.2], ["flowers", 0.12, 0.85], ["bush", 0.78, 0.92]],
  coast: [["palm", 0.05, 0.42, 1.35], ["palm", 0.96, 0.48, 1.45], ["umbrella", 0.16, 0.97, 1.1], ["palm", 0.88, 0.98, 1], ["rock", 0.7, 0.98], ["walkerB", 0.3, 0.98, 1.1], ["shell", 0.5, 1]],
  forest: [["pine", 0.05, 0.5, 1.5], ["bluePine", 0.2, 0.36, 1.7], ["pine", 0.38, 0.42, 1.5], ["bluePine", 0.58, 0.34, 1.8], ["pine", 0.76, 0.44, 1.5], ["bluePine", 0.94, 0.5, 1.6], ["tent", 0.34, 0.78, 1.25], ["campfire", 0.54, 0.86, 1.2], ["walkerC", 0.64, 0.8, 1.1], ["mushroom", 0.12, 0.88, 1.2], ["pine", 0.85, 0.92, 1.1]],
  desert: [["mesa", 0.26, 0.5, 1.25], ["mesa", 0.78, 0.46, 1.1], ["cactus", 0.05, 0.86, 1.3], ["cactus", 0.93, 0.9, 1.2], ["tent", 0.5, 0.8, 1.2], ["campfire", 0.66, 0.92], ["redRock", 0.3, 0.94, 1.1]],
  mountain: [["peak", 0.22, 0.56, 1.05], ["peak", 0.55, 0.46, 1.4], ["peak", 0.88, 0.58, 1], ["cabin", 0.42, 0.92, 1], ["pine", 0.1, 0.9, 1.1], ["bluePine", 0.66, 0.9, 1.2], ["pine", 0.76, 0.98, 1], ["rock", 0.92, 0.94]],
  farm: [["barn", 0.5, 0.5, 1.25], ["crops", 0.12, 0.9, 1.1], ["crops", 0.32, 0.92, 1.1], ["hay", 0.56, 0.84, 1.2], ["hay", 0.68, 0.92, 1.1], ["cow", 0.84, 0.84, 1.2], ["tree", 0.95, 0.5, 1.2]],
  snow: [["cabin", 0.45, 0.62, 1.35], ["snowPine", 0.06, 0.55, 1.5], ["snowPine", 0.2, 0.8, 1.3], ["snowPine", 0.74, 0.48, 1.6], ["snowPine", 0.93, 0.62, 1.4], ["snowman", 0.7, 0.9, 1.2], ["drift", 0.4, 0.96], ["drift", 0.9, 0.94]],
  work: [["tree", 0.04, 0.9, 1.1], ["lamp", 0.3, 0.94, 1.1], ["lamp", 0.7, 0.94, 1.1], ["tree", 0.97, 0.9, 1.1], ["walkerA", 0.42, 0.95, 1.2], ["walkerB", 0.6, 0.98, 1.2], ["bench", 0.18, 0.98]],
  city: [["towerA", 0.08, 0.6, 1.2], ["towerC", 0.27, 0.48, 1.3], ["towerB", 0.46, 0.62, 1.2], ["towerC", 0.64, 0.46, 1.5], ["towerD", 0.8, 0.6, 1.25], ["towerA", 0.96, 0.5, 1.3], ["shop", 0.3, 0.94, 1.05], ["lamp", 0.55, 0.94, 1.1], ["roundTree", 0.68, 0.94], ["walkerB", 0.48, 0.98, 1.2], ["walkerA", 0.84, 0.96, 1.2]],
};

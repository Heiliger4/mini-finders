import {
  AmbientLight, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial,
  Quaternion, Scene, ShadowMaterial, SpotLight, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, type Material,
} from "three";
import { STEP } from "@/components/guidance/tools/road-line";
import { balloonParts, bladeParts, boatParts, cloudParts, join, millParts, officeParts, SHAPES, trophyParts, vanParts, VIEW, wheelParts, WILD, wingParts, type ShapeName } from "@/components/guidance/tools/road-props";

/**
 * The 3D world under a career road.
 *
 * The camera looks straight down from a point far to the south, through a window that is shifted north. So the
 * ground is exactly as flat and as big as the page, and every stop stays under its own words, while all that
 * stands on it leans, and moves against the rest as the page scrolls, as in a real place.
 */
export type Rect = { x: number; y: number; w: number; h: number };
export type Land = { kind: string; top: number; bottom: number; view: Rect; gate: { x: number; y: number }; river: number | null; color: string };
export type StopLook = { state: "open" | "done" | "learning" | "skip"; later: boolean; color: string; x: number; y: number };
export type Spec = { w: number; h: number; /** Points along the road, each STEP further. */ line: Float32Array; total: number; stops: number[]; looks: StopLook[]; lands: Land[]; blocks: Rect[]; finish: { x: number; y: number }; phone: boolean; dark: boolean; font: string; jobColor: string; icon: string | null };
export type World = { build: (spec: Spec) => void; go: (next: number) => void; mark: (looks: StopLook[]) => void; hover: (n: number | null) => void; stop: () => void };

const SPARE = 110; // more canvas above and below the window, so a quick scroll never shows an edge
const FAR = 1250;
const SOUTH = 900;

/** Throws on a device without a graphics chip. `giveUp` is called when one turns out to be too slow, `ready` when the first picture is there. */
export function startWorld(canvas: HTMLCanvasElement, host: HTMLElement, giveUp: () => void, ready: () => void): World {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  // Without a graphics chip the browser draws 3D on the processor, far too slowly, and does not say so.
  const gl = renderer.getContext();
  const chip = gl.getExtension("WEBGL_debug_renderer_info");
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(chip ? chip.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
    renderer.dispose();
    throw new Error("No graphics chip");
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  // Asking whether each program is right makes the page wait for the graphics chip.
  renderer.debug.checkShaderErrors = false;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  camera.matrixAutoUpdate = true;
  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 1.2;
  const sky = new HemisphereLight();
  const fill = new AmbientLight();
  scene.add(sun, sun.target, sky, fill);

  const wind = { value: 0 };
  const swaying = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  swaying.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader = `uniform float wind;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float lean = sin(wind * 1.4 + instanceMatrix[3].x * 0.013 + instanceMatrix[3].y * 0.009) * transformed.z * 0.045;
        transformed.x += lean; transformed.y += lean * 0.35;
      #endif`);
  };
  const solid = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide });
  const glowDay = new MeshLambertMaterial({ vertexColors: true });
  const glowNight = new MeshBasicMaterial({ color: "#ffd873" });

  let spec: Spec | null = null;
  let shown = false;
  let stopped = false;
  let waiting = 0;
  let turnOf = 0;
  let root = new Group();
  let trash: { dispose: () => void }[] = [];
  let seenTo = 0;

  // One item is one tree, one sheep, one house.
  type Item = { shape: ShapeName; x: number; y: number; s: number; turn: number; born: number; index: number; meshes: InstancedMesh[]; alive?: number };
  let items: Item[] = [];
  let movers: ((t: number, dt: number) => void)[] = [];
  let coins: { group: Group; face: Mesh; side: MeshLambertMaterial; look: StopLook; flip: number }[] = [];
  let road: Float32Array = new Float32Array();
  let painted: Mesh | null = null;
  let hovered: number | null = null;
  const mouse = { x: 0, y: 0, toX: 0, toY: 0 };

  // ---- The van, and the arrow over the next stop. They live as long as the world.
  const van = new Group();
  const body = new Group();
  const parts = vanParts();
  const vanBody = new Mesh(join(parts.parts), solid);
  const vanLights = new Mesh(join(parts.glow), glowDay as Material);
  vanBody.castShadow = true;
  body.add(vanBody, vanLights);
  const wheels = [[-15, 18], [15, 18], [-15, -18], [15, -18]].map(([x, y]) => {
    const wheel = new Mesh(join(wheelParts()), solid);
    wheel.position.set(x, y, 7);
    wheel.castShadow = true;
    return wheel;
  });
  const beam = new SpotLight("#ffe9ad", 0, 420, 0.5, 0.7, 0);
  beam.position.set(0, 24, 22);
  beam.target.position.set(0, 220, 0);
  van.add(body, ...wheels, beam, beam.target);
  const arrow = new Mesh(new CylinderGeometry(0, 11, 20, 4).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: "#ffb802", flatShading: true, emissive: "#a86a00", emissiveIntensity: 0.35 }));
  arrow.castShadow = true;
  const ring = new Mesh(new TorusGeometry(38, 2.6, 8, 40), new MeshBasicMaterial({ color: "#ffb802", transparent: true }));
  const dustShape = new IcosahedronGeometry(5, 0);
  const dust = Array.from({ length: 22 }, () => {
    const puff = new Mesh(dustShape, new MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
    puff.userData = { age: 9, dx: 0, dy: 0 };
    return puff;
  });
  scene.add(van, arrow, ring, ...dust);

  const at = (len: number) => {
    const n = Math.max(0, Math.min(road.length / 2 - 1.001, len / STEP));
    const i = Math.floor(n);
    const k = n - i;
    return { x: road[i * 2] * (1 - k) + road[i * 2 + 2] * k, y: road[i * 2 + 1] * (1 - k) + road[i * 2 + 3] * k };
  };

  const trip = { at: 0, from: 0, to: 0, start: 0, time: 0, next: 0, moving: false };
  const waitAt = (next: number) => Math.max(40, spec!.stops[next] - (spec!.phone ? 52 : 80));

  function keep<T extends { dispose: () => void }>(thing: T): T {
    trash.push(thing);
    return thing;
  }
  function mesh(geometry: BufferGeometry, material: Material, shadow: "cast" | "take" | "both" | "none" = "both") {
    const m = new Mesh(keep(geometry), material);
    m.castShadow = shadow === "cast" || shadow === "both";
    m.receiveShadow = shadow === "take" || shadow === "both";
    root.add(m);
    return m;
  }

  /** A strip that follows the road, between two distances from its middle. */
  function strip(a: number, az: number, b: number, bz: number, from = 0, to = road.length / 2 - 1) {
    const points: number[] = [];
    const index: number[] = [];
    for (let i = from; i <= to; i++) {
      const [x, y] = [road[i * 2], road[i * 2 + 1]];
      const [p, q] = [Math.max(0, i - 1), Math.min(road.length / 2 - 1, i + 1)];
      const [dx, dy] = [road[q * 2] - road[p * 2], road[q * 2 + 1] - road[p * 2 + 1]];
      const long = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / long, dx / long];
      points.push(x + nx * a, y + ny * a, az, x + nx * b, y + ny * b, bz);
      const n = (i - from) * 2;
      if (i < to) index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }

  function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const paper = document.createElement("canvas");
    [paper.width, paper.height] = [w, h];
    draw(paper.getContext("2d")!);
    const t = keep(new CanvasTexture(paper));
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function coinFace(look: StopLook, n: number) {
    const dark = spec!.dark;
    return picture(160, 160, (c) => {
      const done = look.state === "done";
      c.fillStyle = done ? "#15803d" : look.state === "skip" ? "#94a3b8" : dark ? "#22304f" : "#ffffff";
      c.beginPath();
      c.arc(80, 80, 80, 0, 7);
      c.fill();
      c.lineWidth = 13;
      c.strokeStyle = done ? "#ffffff" : look.state === "learning" ? "#ffb802" : look.color;
      if (look.later && look.state === "open") c.setLineDash([24, 14]);
      c.beginPath();
      c.arc(80, 80, 70, 0, 7);
      c.stroke();
      c.setLineDash([]);
      if (done || look.state === "skip") {
        c.strokeStyle = "#ffffff";
        c.lineWidth = 15;
        c.lineCap = c.lineJoin = "round";
        c.beginPath();
        if (done) [[50, 83], [72, 105], [112, 58]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        else { c.moveTo(56, 80); c.lineTo(104, 80); }
        c.stroke();
      } else {
        c.fillStyle = dark ? "#ffffff" : "#101b33";
        c.font = `600 74px ${spec!.font}`;
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        c.fillText(String(n + 1), 80, 105);
      }
    });
  }

  // ---- Building
  const pose = new Object3D();
  function place(item: Item, grow: number) {
    pose.position.set(item.x, item.y, 0);
    pose.rotation.set(0, 0, item.turn);
    pose.scale.set(item.s * Math.min(1, 0.5 + grow / 2), item.s * Math.min(1, 0.5 + grow / 2), Math.max(0.001, item.s * grow));
    pose.updateMatrix();
    for (const m of item.meshes) {
      m.setMatrixAt(item.index, pose.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
  }

  function build(next: Spec) {
    const first = !spec;
    const before = spec && trip.to ? trip.at / spec.total : 0;
    spec = next;
    scene.remove(root);
    trash.forEach((x) => x.dispose());
    root.traverse((o) => { if (o instanceof InstancedMesh) o.dispose(); });
    trash = [];
    root = new Group();
    scene.add(root);
    items = [];
    movers = [];
    const { w, h, phone, dark, lands } = next;
    const small = phone ? 0.68 : 1;

    // The road as points, with y going up.
    road = next.line.map((v, i) => (i % 2 ? -v : v));
    const count = road.length / 2;

    // Light
    sky.color.set(dark ? "#8ea6ff" : "#ffffff");
    sky.groundColor.set(dark ? "#1c2540" : "#c9d8b8");
    sky.intensity = dark ? 1.35 : 1.5;
    sun.color.set(dark ? "#a9bdff" : "#fff0d2");
    sun.intensity = dark ? 1.15 : 2.5;
    fill.intensity = dark ? 0.35 : 0.35;
    beam.intensity = dark ? 5 : 0;
    vanLights.material = dark ? glowNight : glowDay;
    const glow = dark ? glowNight : glowDay;

    const shade = mesh(new PlaneGeometry(w, h).translate(w / 2, -h / 2, 0.2), keep(new ShadowMaterial({ opacity: dark ? 0.45 : 0.27 })), "take");
    shade.renderOrder = -1;

    // The road: a slab with a kerb on each side.
    const half = phone ? 15 : 24;
    const kerb = keep(new MeshLambertMaterial({ color: dark ? "#8b9ab5" : "#f4f6fa", side: DoubleSide }));
    const tar = keep(new MeshLambertMaterial({ color: dark ? "#3a4663" : "#39445f", side: DoubleSide }));
    for (const s of [-1, 1]) {
      mesh(strip(s * (half + 5), 0, s * (half + 5), 8), kerb);
      mesh(strip(s * (half + 5), 8, s * half, 8), kerb);
    }
    mesh(strip(-half, 6, half, 6), tar, "take");
    painted = mesh(strip(-half, 6.5, half, 6.5), keep(new MeshLambertMaterial({ color: dark ? "#2f6bff" : "#2463eb", side: DoubleSide })), "take");
    const dashes: BufferGeometry[] = [];
    for (let i = 1; i + 2 < count; i += 5) dashes.push(strip(-1.7, 7.1, 1.7, 7.1, i, i + 2));
    mesh(join(dashes), keep(new MeshLambertMaterial({ color: "#ffffff", side: DoubleSide })), "take");
    mesh(new CylinderGeometry(half + 5, half + 5, 7.6, 24).rotateX(Math.PI / 2).translate(road[0], road[1], 3.8), kerb);

    // Stops
    coins = next.looks.map((look, n) => {
      const group = new Group();
      const r = phone ? 23 : 31;
      const side = keep(new MeshLambertMaterial({ color: look.state === "done" ? "#0f6a32" : look.color }));
      const edge = new Mesh(keep(new CylinderGeometry(r, r + 2, 13, 36).rotateX(Math.PI / 2)), side);
      edge.castShadow = true;
      const face = new Mesh(keep(new CircleGeometry(r, 36).translate(0, 0, 6.7)), keep(new MeshBasicMaterial({ map: coinFace(look, n) })));
      group.add(edge, face);
      group.position.set(look.x, -look.y, 13);
      root.add(group);
      return { group, face, side, look, flip: 9 };
    });

    const free = makeFree(next, half);
    let seed = 7;
    const chance = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const add = (shape: ShapeName, x: number, y: number, s: number, turn = 0) => items.push({ shape, x, y: -y, s, turn, born: -1, index: 0, meshes: [], ...(/sheep|cow|walker/.test(shape) && { alive: chance() * 9 }) });

    for (const land of lands) {
      const v = land.view;
      const size = Math.min(1.25, Math.max(0.62, v.w / 400));
      for (const [shape, u, d, s = 1] of VIEW[land.kind]) add(shape, v.x + u * v.w, v.y + d * v.h, s * size, /peak|mesa|tower|house|House|barn|cabin|shop|tent/.test(shape) ? 0 : (chance() - 0.5) * 0.9);
      free.block({ x: v.x - 12, y: v.y - 10, w: v.w + 24, h: v.h + 24 });
      extras(land, v, size, glow, chance);
      if (land.river !== null) river(land.river, w, half);
      gate(land, lands.indexOf(land), small);
    }

    // What grows by itself, wherever there is room.
    for (const land of lands) {
      const wild = WILD[land.kind].flatMap(([name, n]) => Array<ShapeName>(n).fill(name));
      const tries = Math.min(phone ? 160 : 900, ((land.bottom - land.top) * w) / (phone ? 1500 : 1300));
      for (let i = 0; i < tries; i++) {
        const shape = wild[Math.floor(chance() * wild.length)];
        const s = (0.8 + chance() * 0.45) * (phone ? 0.75 : 1);
        const [x, y] = [chance() * w, land.top + 34 + chance() * (land.bottom - land.top - 50)];
        if (land.river !== null && y < land.river + 78 && y > land.river - 78) continue;
        if (free.take(x, y, SHAPES[shape].r * s, SHAPES[shape].h * s)) add(shape, x, y, s, /tower|house|House|cabin|shop|mesa|Peak/.test(shape) ? 0 : (chance() - 0.5) * 1.6);
      }
    }
    // One mesh for each kind of thing.
    const kinds = new Map<ShapeName, Item[]>();
    for (const item of items) kinds.set(item.shape, [...(kinds.get(item.shape) ?? []), item]);
    for (const [name, list] of kinds) {
      const shape = SHAPES[name];
      const meshes: InstancedMesh[] = [new InstancedMesh(keep(join(shape.parts)), "wind" in shape ? swaying : solid, list.length)];
      if ("glow" in shape && shape.glow) meshes.push(new InstancedMesh(keep(join(shape.glow)), glow, list.length));
      meshes[0].castShadow = true;
      meshes[0].receiveShadow = list.length < 60;
      for (const m of meshes) { m.frustumCulled = false; root.add(m); }
      list.forEach((item, index) => {
        Object.assign(item, { index, meshes });
        // What you have already passed does not grow again.
        const old = still || -item.y < seenTo;
        item.born = old ? 0 : -1;
        place(item, old ? 1 : 0);
      });
    }

    trophy(next, small);
    air(next, chance);
    van.scale.setScalar(phone ? 0.68 : 1.18);
    ring.scale.setScalar(phone ? 0.74 : 1);
    arrow.scale.setScalar(phone ? 0.75 : 1);
    if (first) trip.at = still ? waitAt(trip.next) : 30;
    else trip.at = before * next.total;
    drive(trip.next, !first);
    resize();
    if (shown) return;
    // The chip prepares its programs beside the page. Until then the flat road stays.
    renderer.compile(scene, camera);
    window.clearTimeout(waiting);
    const started = performance.now();
    const look = () => {
      if (stopped) return;
      const programs = (renderer.info.programs ?? []) as unknown as { isReady: () => boolean }[];
      if (!programs.every((x) => x.isReady()) && performance.now() - started < 8000) {
        waiting = window.setTimeout(look, 30);
        return;
      }
      shown = true;
      trip.start = performance.now() + 150;
      draw(performance.now());
      ready();
    };
    waiting = window.setTimeout(look, 30);
  }

  /** Remembers which ground is taken: by the road, by words, and by other things. */
  function makeFree(s: Spec, half: number) {
    const taken: Rect[] = s.blocks.map((b) => ({ x: b.x - 6, y: b.y - 4, w: b.w + 12, h: b.h + 8 }));
    const hits = (x0: number, y0: number, x1: number, y1: number) => taken.some((b) => x1 > b.x && x0 < b.x + b.w && y1 > b.y && y0 < b.y + b.h);
    return {
      block: (r: Rect) => void taken.push(r),
      take(x: number, y: number, r: number, h: number) {
        if (hits(x - r, y - h * 0.85, x + r, y + r * 0.7)) return false;
        for (let i = 0; i < road.length; i += 4) {
          const [dx, dy] = [road[i] - x, -road[i + 1] - y];
          // Tall things may not hide the road that runs behind them.
          if (Math.abs(dx) < half + r + 8 && dy < half + r + 6 && dy > -(half + h * 0.8 + 6)) return false;
        }
        taken.push({ x: x - r * 0.8, y: y - r * 0.8, w: r * 1.6, h: r * 1.6 });
        return true;
      },
    };
  }

  /** The things in a land that move, and the lake and office that belong to one land only. */
  function extras(land: Land, v: Rect, size: number, glow: Material, chance: () => number) {
    const spot = (u: number, d: number) => [v.x + u * v.w, -(v.y + d * v.h)] as const;
    if (land.kind === "coast") {
      const [x, y] = spot(0.5, 0.6);
      const deep = Math.min(v.h * 0.29, v.w * 0.28);
      const sand = mesh(new CircleGeometry(1, 44).scale(v.w * 0.47, deep + 12, 1), keep(new MeshLambertMaterial({ color: spec!.dark ? "#8d7c4d" : "#fff0c4" })), "take");
      sand.position.set(x, y, 0.5);
      water(new CircleGeometry(1, 44), v.w * 0.43, deep, x, y, 1.4);
      for (const [u, d, s, wait] of [[0.42, 0.64, 1.25, 0], [0.68, 0.56, 0.85, 2]]) {
        const boat = mesh(join(boatParts()), solid);
        boat.scale.setScalar(s * size);
        const [bx, by] = spot(u, d);
        movers.push((t) => { boat.position.set(bx + Math.sin(t * 0.35 + wait) * 16, by, 3 + Math.sin(t * 1.6 + wait) * 1.5); boat.rotation.set(Math.sin(t * 1.3 + wait) * 0.06, Math.sin(t * 1.1 + wait) * 0.09, Math.sin(t * 0.35 + wait) * 0.12); });
      }
    }
    if (land.kind === "farm") {
      const [x, y] = spot(0.16, 0.56);
      const mill = mesh(join(millParts()), solid);
      const blades = mesh(join(bladeParts()), solid);
      mill.position.set(x, y, 0);
      mill.scale.setScalar(1.2 * size);
      blades.position.set(x, y - 20 * size, 70 * size);
      blades.scale.setScalar(1.05 * size);
      movers.push((t) => { blades.rotation.set(-0.35, t * 0.7, 0, "XYZ"); });
    }
    if (land.kind === "work") {
      const [x, y] = spot(0.5, 0.66);
      const { parts: walls, glow: lights } = officeParts(spec!.jobColor);
      const office = new Group();
      const a = new Mesh(keep(join(walls)), solid);
      a.castShadow = a.receiveShadow = true;
      office.add(a, new Mesh(keep(join(lights)), glow));
      const map = picture(256, 160, (c) => { c.fillStyle = spec!.jobColor; c.fillRect(0, 0, 256, 160); c.strokeStyle = "#ffffff"; c.lineWidth = 12; c.strokeRect(6, 6, 244, 148); });
      if (spec!.icon) {
        const image = new Image();
        image.onload = () => { (map.image as HTMLCanvasElement).getContext("2d")!.drawImage(image, 78, 30, 100, 100); map.needsUpdate = true; if (still) draw(performance.now()); };
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(spec!.icon)}`;
      }
      const sign = new Mesh(keep(new PlaneGeometry(88, 55)), keep(new MeshBasicMaterial({ map })));
      sign.position.set(0, -6, 116);
      sign.rotation.x = 0.75;
      office.add(sign);
      office.position.set(x, y, 0);
      office.scale.setScalar(Math.min(1.25, v.w / 330));
      root.add(office);
    }
    if (land.kind === "mountain" || land.kind === "city" || land.kind === "desert") {
      const balloon = mesh(join(balloonParts()), solid, "cast");
      const [x, y] = spot(0.2 + chance() * 0.5, 0.75);
      balloon.scale.setScalar(size);
      movers.push((t) => balloon.position.set(x + Math.sin(t * 0.12) * 60, y + Math.cos(t * 0.09) * 14, 120 + Math.sin(t * 0.5) * 9));
    }
    if (land.kind === "snow") {
      const n = spec!.phone ? 90 : 260;
      const flakes = Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? chance() * spec!.w : i % 3 === 1 ? -(land.top + chance() * (land.bottom - land.top)) : chance() * 260));
      const g = keep(new BufferGeometry());
      const place3 = new Float32BufferAttribute(flakes, 3);
      g.setAttribute("position", place3);
      const snow = new Points(g, keep(new PointsMaterial({ color: "#ffffff", size: 4.5, sizeAttenuation: false, transparent: true, opacity: 0.95 })));
      snow.frustumCulled = false;
      root.add(snow);
      movers.push((t, dt) => {
        for (let i = 0; i < n; i++) place3.setZ(i, (place3.getZ(i) - dt * (26 + (i % 5) * 7) + 260) % 260);
        snow.position.x = Math.sin(t * 0.4) * 14;
        place3.needsUpdate = true;
      });
    }
  }

  function water(shape: BufferGeometry, sx: number, sy: number, x: number, y: number, z: number) {
    const m = mesh(shape, keep(new MeshStandardMaterial({ color: spec!.dark ? "#2a78b5" : "#38a9e4", roughness: 0.25, metalness: 0.1 })), "take");
    m.scale.set(sx, sy, 1);
    m.position.set(x, y, z);
    return m;
  }

  function river(mid: number, w: number, half: number) {
    const across = Math.ceil(w / 26);
    const wave = (x: number) => Math.sin(x * 0.008) * 12 + Math.sin(x * 0.021 + 1) * 5;
    const bed = (wide: number, z: number, parts = 1) => {
      const g = new PlaneGeometry(w, wide, across, parts).translate(w / 2, -mid, z);
      const p = g.getAttribute("position");
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + wave(p.getX(i)));
      g.computeVertexNormals();
      return g;
    };
    mesh(bed(122, 0.6), keep(new MeshLambertMaterial({ color: spec!.dark ? "#6b5f3d" : "#fff0c4" })), "take");
    const g = bed(94, 4.5, 7);
    mesh(g, keep(new MeshStandardMaterial({ color: spec!.dark ? "#2a78b5" : "#38a9e4", roughness: 0.2, metalness: 0.15, flatShading: true })), "take");
    const p = g.getAttribute("position");
    movers.push((t) => {
      for (let i = 0; i < p.count; i++) p.setZ(i, 4.5 + Math.sin(t * 1.7 + p.getX(i) * 0.05 + p.getY(i) * 0.09) * 1.5 + Math.sin(t * 1.1 + p.getX(i) * 0.023) * 1.2);
      p.needsUpdate = true;
    });
    // The bridge stands where the road meets the water.
    for (let i = 0; i < road.length; i += 2) {
      if (Math.abs(road[i + 1] + mid) > STEP) continue;
      const wood = keep(new MeshLambertMaterial({ color: "#a56a3e", flatShading: true }));
      for (const s of [-1, 1]) {
        const x = road[i] + s * (half + 9);
        const rail = new CylinderGeometry(2.6, 2.6, 142, 7);
        mesh(rail.clone().translate(x, -mid, 27), wood);
        mesh(rail.translate(x, -mid, 16), wood);
        for (let n = -3; n <= 3; n++) mesh(new CylinderGeometry(3.2, 3.2, 32, 7).rotateX(Math.PI / 2).translate(x, -mid + n * 22, 16), wood);
      }
      break;
    }
  }

  /** The gate you drive through at the start of a stage. */
  function gate(land: Land, n: number, small: number) {
    const group = new Group();
    const wood = keep(new MeshLambertMaterial({ color: "#fdf6ea", flatShading: true }));
    for (const s of [-1, 1]) {
      const post = new Mesh(keep(new CylinderGeometry(4, 5, 82, 9).rotateX(Math.PI / 2).translate(s * 42, 0, 41)), wood);
      const top = new Mesh(keep(new IcosahedronGeometry(7, 1).translate(s * 42, 0, 86)), keep(new MeshLambertMaterial({ color: "#ffb802", flatShading: true })));
      post.castShadow = top.castShadow = true;
      group.add(post, top);
    }
    const map = picture(320, 96, (c) => {
      c.fillStyle = land.color;
      c.fillRect(0, 0, 320, 96);
      c.fillStyle = "#ffffff";
      c.font = `600 56px ${spec!.font}`;
      c.textAlign = "center";
      c.fillText(`Stage ${n + 1}`, 160, 67);
    });
    const banner = new Mesh(keep(new PlaneGeometry(92, 28, 10, 1)), keep(new MeshLambertMaterial({ map, side: DoubleSide })));
    banner.position.set(0, -3, 69);
    banner.rotation.x = 0.85;
    banner.castShadow = true;
    group.add(banner);
    group.position.set(land.gate.x, -land.gate.y, 0);
    group.scale.setScalar(small);
    root.add(group);
    const p = banner.geometry.getAttribute("position");
    movers.push((t) => {
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 3 + p.getX(i) * 0.09) * 1.8);
      p.needsUpdate = true;
    });
  }

  function trophy(s: Spec, small: number) {
    const cup = mesh(join(trophyParts()), solid);
    cup.scale.setScalar(1.25 * small);
    cup.position.set(s.finish.x, -s.finish.y, 0);
    movers.push((t) => { cup.rotation.z = Math.sin(t * 0.6) * 0.5; });
    // Paper rain, once the whole road is done.
    const colors = ["#ff5d5d", "#ffb802", "#2f9e8f", "#4f7cff", "#d9649b"].map((c) => new Color(c));
    const rain = new InstancedMesh(keep(new PlaneGeometry(8, 5)), keep(new MeshLambertMaterial({ side: DoubleSide })), 130);
    rain.frustumCulled = false;
    for (let i = 0; i < 130; i++) rain.setColorAt(i, colors[i % 5]);
    root.add(rain);
    const m = new Matrix4();
    const q = new Quaternion();
    const axis = new Vector3();
    movers.push((t) => {
      rain.visible = trip.next >= s.looks.length && !trip.moving;
      if (!rain.visible) return;
      for (let i = 0; i < 130; i++) {
        const fall = (t * (0.16 + (i % 7) * 0.02) + i * 0.137) % 1;
        axis.set(Math.sin(i), Math.cos(i * 2), 0.4).normalize();
        q.setFromAxisAngle(axis, t * 3 + i);
        m.compose(new Vector3(s.finish.x + Math.sin(i * 12.9) * 230 + Math.sin(t + i) * 14, -s.finish.y - 30 + Math.cos(i * 7.7) * 130, 250 * (1 - fall)), q, new Vector3(1, 1, 1));
        rain.setMatrixAt(i, m);
      }
      rain.instanceMatrix.needsUpdate = true;
    });
  }

  /** Clouds and birds. They pass under the words, never over them. */
  function air(s: Spec, chance: () => number) {
    const white = keep(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: s.dark ? 0.35 : 0.93 }));
    const puff = keep(join(cloudParts()));
    s.lands.forEach((land, n) => {
      if (land.kind === "desert") return;
      const cloud = new Mesh(puff, white);
      cloud.castShadow = true;
      cloud.scale.setScalar((s.phone ? 0.55 : 0.95) + chance() * 0.35);
      root.add(cloud);
      const [y, pace, from] = [-(land.view.y + land.view.h * 0.55), 9 + chance() * 8, chance() * s.w];
      movers.push((t) => cloud.position.set(((from + t * pace) % (s.w + 300)) - 150, y, 190 + (n % 3) * 22));
      const flock = new Group();
      for (let i = 0; i < 4; i++) {
        const bird = new Group();
        for (const side of [1, -1]) {
          const wing = new Mesh(keep(join(wingParts())), solid);
          wing.scale.set(side, 1, 1);
          bird.add(wing);
        }
        bird.position.set((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 20, -Math.ceil(i / 2) * 18, 0);
        bird.rotation.z = -Math.PI / 2;
        flock.add(bird);
      }
      flock.scale.setScalar(s.phone ? 0.6 : 0.9);
      root.add(flock);
      const [fy, wait] = [-(land.top + (land.bottom - land.top) * (0.35 + chance() * 0.4)), chance() * 900];
      movers.push((t) => {
        flock.position.set(((wait + t * 62) % (s.w + 900)) - 100, fy + Math.sin(t * 0.4 + n) * 60, 165);
        flock.children.forEach((bird, i) => bird.children.forEach((wing, k) => { wing.rotation.y = (k ? 1 : -1) * Math.sin(t * 9 + i) * 0.7; }));
      });
    });
  }

  // ---- Driving
  function drive(next: number, stay = false) {
    trip.next = next;
    if (!spec) return;
    const goal = waitAt(next);
    if (still || (stay && !trip.moving)) {
      trip.at = trip.to = goal;
      trip.moving = false;
      if (still) requestAnimationFrame((t) => draw(t));
      return;
    }
    Object.assign(trip, { from: trip.at, to: goal, start: performance.now(), time: Math.min(4200, 900 + Math.abs(goal - trip.at) * 2.6), moving: true });
  }

  let last = 0;
  let spin = 0;
  let turn = 0;
  let nextPuff = 0;
  function moveVan(now: number, dt: number) {
    const was = trip.at;
    if (trip.moving) {
      const k = Math.max(0, Math.min(1, (now - trip.start) / trip.time));
      trip.at = trip.from + (trip.to - trip.from) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
      if (k === 1) trip.moving = false;
    }
    const [a, b] = [at(trip.at - 14), at(trip.at + 14)];
    const p = at(trip.at);
    const angle = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    const bend = Math.atan2(Math.sin(angle - turn), Math.cos(angle - turn));
    turn = angle;
    van.position.set(p.x, p.y, 6.5);
    van.rotation.z = angle;
    const speed = dt ? (trip.at - was) / dt : 0;
    spin -= (trip.at - was) / 7;
    for (const wheel of wheels) wheel.rotation.x = spin;
    body.rotation.y += (Math.max(-0.14, Math.min(0.14, bend * 2.4)) - body.rotation.y) * 0.15;
    body.position.z = still ? 0 : Math.sin(now * (trip.moving ? 0.03 : 0.006)) * (trip.moving ? 0.9 : 0.5);
    painted?.geometry.setDrawRange(0, Math.max(0, Math.floor(trip.at / STEP)) * 6);
    if (trip.moving && speed > 60 && now > nextPuff) {
      nextPuff = now + 55;
      const puff = dust.reduce((x, y) => (y.userData.age > x.userData.age ? y : x));
      const s = van.scale.x;
      puff.position.set(p.x + Math.sin(angle) * 30 * s + (Math.random() - 0.5) * 16, p.y - Math.cos(angle) * 30 * s + (Math.random() - 0.5) * 16, 10);
      puff.userData = { age: 0, dx: (Math.random() - 0.5) * 26, dy: (Math.random() - 0.5) * 26 };
    }
    for (const puff of dust) {
      const u = puff.userData as { age: number; dx: number; dy: number };
      u.age += dt;
      puff.visible = u.age < 0.8;
      if (!puff.visible) continue;
      puff.position.x += u.dx * dt;
      puff.position.y += u.dy * dt;
      puff.position.z += 24 * dt;
      puff.scale.setScalar((0.5 + u.age * 2) * van.scale.x);
      (puff.material as MeshLambertMaterial).opacity = 0.75 * (1 - u.age / 0.8);
    }
  }

  // ---- Drawing
  let [cw, ch] = [0, 0];
  let quality = 1;
  function resize() {
    if (!spec) return;
    cw = spec.w;
    ch = Math.min(spec.h, window.innerHeight + SPARE * 2);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.sqrt(3_600_000 / (cw * ch)), 2) * quality);
    renderer.setSize(cw, ch, false);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    const reach = Math.max(cw, ch) / 2 + 260;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 3600 });
    sun.shadow.camera.updateProjectionMatrix();
    const px = spec.phone ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== px) {
      sun.shadow.mapSize.set(px, px);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    draw(performance.now());
  }

  function draw(now: number) {
    if (!spec || !cw || !shown) return;
    const dt = still ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = still ? 3 : now / 1000;
    const box = host.getBoundingClientRect();
    const top = Math.max(0, Math.min(spec.h - ch, -box.top - SPARE));
    canvas.style.transform = `translateY(${top}px)`;
    const mid = -box.top + window.innerHeight / 2;

    mouse.x += (mouse.toX - mouse.x) * 0.06;
    mouse.y += (mouse.toY - mouse.y) * 0.06;
    const [ex, ey] = [cw / 2 + mouse.x * 170, -mid - SOUTH - mouse.y * 110];
    camera.position.set(ex, ey, FAR);
    const near = 20;
    const k = near / FAR;
    camera.projectionMatrix.makePerspective((0 - ex) * k, (cw - ex) * k, (-top - ey) * k, (-(top + ch) - ey) * k, near, FAR + 60);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // The light moves in steps, so shadows do not shiver while you scroll.
    const centre = Math.round((top + ch / 2) / 120) * 120;
    sun.target.position.set(cw / 2, -centre, 0);
    sun.position.set(cw / 2 - 900, -centre - 380, 1150);

    wind.value = t;
    const low = -box.top + window.innerHeight * 0.93;
    seenTo = Math.max(seenTo, low);
    for (const item of items) {
      if (item.born < 0) {
        if (-item.y < low) item.born = now + ((item.x * 7) % 260);
      } else if (item.born > 0) {
        const p = Math.max(0, (now - item.born) / 650);
        if (p >= 1) { item.born = 0; place(item, 1); }
        else place(item, p ? 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2 : 0);
      } else if (item.alive !== undefined && dt && Math.abs(-item.y - mid) < window.innerHeight) {
        // Sheep, cows and people hop and look around.
        const hop = Math.max(0, Math.sin(t * 2.2 + item.alive * 5)) ** 6;
        pose.position.set(item.x + Math.sin(t * 0.3 + item.alive) * 9, item.y, hop * 6);
        pose.rotation.set(0, 0, item.turn + Math.sin(t * 0.5 + item.alive) * 0.4);
        pose.scale.setScalar(item.s);
        pose.updateMatrix();
        for (const m of item.meshes) { m.setMatrixAt(item.index, pose.matrix); m.instanceMatrix.needsUpdate = true; }
      }
    }
    for (const move of movers) move(t, dt);
    moveVan(now, dt);

    coins.forEach((coin, n) => {
      coin.flip += dt * 1.7;
      const f = Math.min(1, coin.flip);
      const isNext = n === trip.next;
      coin.group.position.z = 13 + Math.sin(f * Math.PI) * 70 + (hovered === n ? 9 : 0) + (isNext && !still ? Math.sin(t * 2.6) * 2 + 2 : 0);
      coin.group.rotation.x = f < 1 ? (1 - (1 - f) ** 2) * Math.PI * 4 : 0;
    });
    const target = coins[trip.next];
    arrow.visible = ring.visible = Boolean(target);
    if (target) {
      const { x, y } = target.group.position;
      arrow.position.set(x, y, 62 + Math.abs(Math.sin(t * 2.6)) * 16);
      arrow.rotation.z = t * 1.6;
      const wave = still ? 0 : (t * 0.7) % 1;
      ring.position.set(x, y, 9);
      ring.scale.setScalar((spec.phone ? 0.74 : 1) * (1 + wave * 0.5));
      (ring.material as MeshBasicMaterial).opacity = 1 - wave;
    }
    // Shadows are half of the work, and every second picture is enough for them.
    renderer.shadowMap.needsUpdate = still || turnOf++ % 2 === 0;
    renderer.render(scene, camera);
  }

  // Draw only while the road is on the screen. A slow machine gets fewer pixels, not fewer frames.
  let frame = 0;
  let visible = false;
  let slow = 0;
  let previous = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - previous;
    previous = now;
    if (!shown) return;
    slow = gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && quality < 0.45 && gap > 60) return giveUp();
    if (slow > 45 && quality > 0.45) {
      quality *= 0.8;
      slow = 0;
      resize();
    }
    draw(now);
  };
  const watch = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(frame);
    previous = last = performance.now();
    if (visible && !still) frame = requestAnimationFrame(loop);
  });
  watch.observe(host);
  const onScroll = () => { if (still) requestAnimationFrame(draw); };
  const onSize = () => resize();
  const onMouse = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || still) return;
    mouse.toX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.toY = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onSize);
  window.addEventListener("pointermove", onMouse, { passive: true });

  return {
    build,
    go: (next) => { if (next !== trip.next || !spec) drive(next); },
    mark(looks) {
      if (!spec) return;
      looks.forEach((look, n) => {
        const coin = coins[n];
        if (!coin || (coin.look.state === look.state && coin.look.later === look.later)) return;
        if (look.state === "done" && !still) coin.flip = 0;
        coin.look = look;
        coin.side.color.set(look.state === "done" ? "#0f6a32" : look.color);
        (coin.face.material as MeshBasicMaterial).map = coinFace(look, n);
      });
      if (still) requestAnimationFrame(draw);
    },
    hover: (n) => { hovered = n; if (still) requestAnimationFrame(draw); },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onSize);
      window.removeEventListener("pointermove", onMouse);
      trash.forEach((x) => x.dispose());
      scene.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });
      renderer.dispose();
    },
  };
}

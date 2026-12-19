"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * A 3D airliner that flies a half circle over the hero: in from the bottom right, over the top of
 * the globe, out at the bottom left. It is modelled here from simple shapes, so there is no image
 * or model file to download. The wings are lofted from airfoil sections (thick and rounded at the
 * root, thin at the tip, swept back and angled up), the engines hang from pylons under the leading
 * edge, and the fuselage is a smooth lathe with a blue belly and the Finders name on its side.
 */

const BLUE = 0x1f5fe6;
const LENGTH = 10; // model units, nose at -x, tail at +x
const R = 0.55; // fuselage radius
const FLIGHT_SECONDS = 18;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Half thickness of a NACA four-digit section at chord fraction x, for thickness ratio t. */
const naca = (x: number, t: number) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);

type WingSpec = {
  z0: number; // where the root starts, inside the fuselage
  span: number;
  rootX: number; // leading edge at the root
  sweep: number; // how far back the leading edge is at the tip
  rootChord: number;
  tipChord: number;
  rootT: number; // thickness ratios
  tipT: number;
  dihedral: number; // rise per unit of span
  twist: number; // radians of washout at the tip
};

/** The leading edge x at a distance z along the span. */
const leadingEdge = (w: WingSpec, z: number) => w.rootX + w.sweep * Math.pow(Math.min(1, Math.max(0, (z - w.z0) / w.span)), 1.12);
const wingY = (w: WingSpec, z: number) => w.dihedral * (z - w.z0);

/** A wing lofted from airfoil sections along the span. */
function loftWing(w: WingSpec, top: THREE.Color, bottom: THREE.Color) {
  const stations = 16;
  const m = 14; // points along each surface
  const ring = 2 * m;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const s = i / stations;
    const sp = Math.pow(s, 1.12);
    const chord = lerp(w.rootChord, w.tipChord, sp);
    const t = lerp(w.rootT, w.tipT, s);
    const xl = leadingEdge(w, w.z0 + s * w.span);
    const z = w.z0 + s * w.span;
    const y0 = wingY(w, z);
    const psi = -w.twist * s;
    const pts: [number, number, boolean][] = [];
    for (let j = 0; j <= m; j++) {
      const xc = (1 - Math.cos((Math.PI * j) / m)) / 2;
      pts.push([xc, naca(xc, t), true]);
    }
    for (let j = m - 1; j >= 1; j--) {
      const xc = (1 - Math.cos((Math.PI * j) / m)) / 2;
      pts.push([xc, -naca(xc, t), false]);
    }
    for (const [xc, yc, upper] of pts) {
      const dx = xc * chord;
      const dy = yc * chord;
      positions.push(xl + dx * Math.cos(psi) - dy * Math.sin(psi), y0 + dx * Math.sin(psi) + dy * Math.cos(psi), z);
      const c = upper ? top : bottom;
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      const c = (i + 1) * ring + j;
      const d = (i + 1) * ring + ((j + 1) % ring);
      indices.push(a, c, b, b, c, d);
    }
  }
  // Close the tip.
  const centre = positions.length / 3;
  let cx = 0, cy = 0, cz = 0;
  for (let j = 0; j < ring; j++) {
    const k = (stations * ring + j) * 3;
    cx += positions[k]; cy += positions[k + 1]; cz += positions[k + 2];
  }
  positions.push(cx / ring, cy / ring, cz / ring);
  colors.push(top.r, top.g, top.b);
  for (let j = 0; j < ring; j++) indices.push(centre, stations * ring + ((j + 1) % ring), stations * ring + j);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function nacelle(scale: number, body: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  const pts: [number, number][] = [[0.25, -0.62], [0.285, -0.55], [0.305, -0.4], [0.31, -0.1], [0.3, 0.25], [0.26, 0.55], [0.2, 0.7]];
  pts.forEach(([r, y]) => prof.push(new THREE.Vector2(r, y)));
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 36).rotateZ(-Math.PI / 2), body);
  const intake = new THREE.Mesh(new THREE.CircleGeometry(0.235, 32).rotateY(-Math.PI / 2), dark);
  intake.position.x = -0.6;
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 16).rotateZ(Math.PI / 2), metal);
  hub.position.x = -0.66;
  const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 24).rotateZ(-Math.PI / 2), metal);
  exhaust.position.x = 0.78;
  g.add(shell, intake, hub, exhaust);
  g.scale.setScalar(scale);
  return g;
}

function textTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildPlane() {
  const plane = new THREE.Group();
  const white = new THREE.Color(0xffffff);
  const under = new THREE.Color(0xc9d4e6);

  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.08 });
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.06, side: THREE.DoubleSide });
  const blueMat = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0e1730, roughness: 0.25, metalness: 0.5 });
  const engMat = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, roughness: 0.28, metalness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8e9bb2, roughness: 0.35, metalness: 0.8 });

  // Fuselage: a lathe with a rounded nose and a tail that tapers and sweeps up.
  const prof: THREE.Vector2[] = [];
  const N = 90;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let r = R;
    if (t < 0.13) r = R * Math.sqrt(1 - Math.pow(1 - t / 0.13, 2));
    else if (t > 0.74) r = R * (1 - 0.86 * Math.pow((t - 0.74) / 0.26, 1.5));
    prof.push(new THREE.Vector2(Math.max(r, 0.015), (t - 0.5) * LENGTH));
  }
  const fus = new THREE.LatheGeometry(prof, 72).rotateZ(-Math.PI / 2);
  const pos = fus.getAttribute("position");
  const col: number[] = [];
  const blue = new THREE.Color(BLUE);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const lift = 0.5 * Math.pow(smooth(2.4, 5, x), 1.7); // tail upsweep
    const belly = smooth(-0.26 * R, -0.5 * R, y) * smooth(-4.6, -3.8, x); // blue below, white at the nose
    y += lift;
    pos.setY(i, y);
    const c = white.clone().lerp(blue, belly);
    col.push(c.r, c.g, c.b);
  }
  fus.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  fus.computeVertexNormals();
  plane.add(new THREE.Mesh(fus, bodyMat));

  // Cabin windows, both sides.
  const wins = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), darkMat, 2 * 34);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (let x = -3.4; x <= 3.0; x += 0.19) {
    for (const side of [1, -1]) {
      const yy = 0.0;
      const z = side * Math.sqrt(R * R - yy * yy) * 1.0;
      m4.compose(new THREE.Vector3(x, yy, z), new THREE.Quaternion(), new THREE.Vector3(1.15, 1.45, 0.4));
      wins.setMatrixAt(k++, m4);
    }
  }
  wins.count = k;
  plane.add(wins);

  // Cockpit glass.
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), darkMat);
  glass.scale.set(0.55, 0.24, 0.92);
  glass.position.set(-4.42, 0.2, 0);
  plane.add(glass);

  // The Finders name on both sides, wrapped onto the curve of the fuselage.
  const nameTex = textTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = "italic 900 205px Inter, 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#12296b";
    ctx.fillText("FINDERS", w / 2, h / 2 + 6);
  }, 1024, 256);
  const nameMat = new THREE.MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  const textY = 0.27; // above the windows, on the upper side of the body
  for (const side of [1, -1]) {
    const g = new THREE.PlaneGeometry(2.6, 0.52, 48, 10);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i) + textY;
      p.setZ(i, side * (Math.sqrt(Math.max(R * R - yy * yy, 0.01)) + 0.005));
      p.setY(i, yy);
      if (side === -1) p.setX(i, -p.getX(i)); // read the right way round from the far side
    }
    g.computeVertexNormals();
    const decal = new THREE.Mesh(g, nameMat);
    decal.position.set(-2.1, 0, 0);
    plane.add(decal);
  }

  // Belly fairing where the wing meets the body.
  const fair = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), bodyMat);
  const fairCols: number[] = [];
  for (let i = 0; i < (fair.geometry.getAttribute("position") as THREE.BufferAttribute).count; i++) fairCols.push(0.93, 0.95, 0.98);
  fair.geometry.setAttribute("color", new THREE.Float32BufferAttribute(fairCols, 3));
  fair.scale.set(2.5, 0.32, 0.6);
  fair.position.set(0.9, -0.36, 0);
  plane.add(fair);

  // Main wings.
  const wing: WingSpec = { z0: 0.3, span: 5.0, rootX: -1.1, sweep: 3.35, rootChord: 3.5, tipChord: 0.8, rootT: 0.13, tipT: 0.085, dihedral: 0.105, twist: 0.05 };
  const wingGeo = loftWing(wing, white, under);
  const wingBase = -0.3;
  const makeSide = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.position.y = wingBase;
    g.add(new THREE.Mesh(wingGeo, wingMat));

    // Winglet at the tip.
    const zt = wing.z0 + wing.span;
    const xt = leadingEdge(wing, zt);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.72, 0);
    shape.lineTo(0.62, 0.95);
    shape.lineTo(0.2, 1.0);
    shape.closePath();
    const wl = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), blueMat);
    wl.position.set(xt + 0.12, wingY(wing, zt) + 0.02, zt - 0.03);
    wl.rotation.x = -0.1;
    g.add(wl);

    // Engines hung under the leading edge on pylons.
    for (const [z, sc] of [[1.85, 1], [3.45, 0.9]] as const) {
      const xl = leadingEdge(wing, z);
      const yw = wingY(wing, z);
      const e = nacelle(sc, engMat, darkMat, metalMat);
      e.position.set(xl - 0.18, yw - 0.5 * sc, z);
      g.add(e);
      const py = new THREE.Mesh(new THREE.BoxGeometry(0.95 * sc, 0.4 * sc, 0.07), wingMat);
      const cols: number[] = [];
      for (let i = 0; i < (py.geometry.getAttribute("position") as THREE.BufferAttribute).count; i++) cols.push(0.93, 0.95, 0.98);
      py.geometry.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      py.position.set(xl + 0.2, yw - 0.2 * sc, z);
      py.rotation.z = 0.12;
      g.add(py);
    }

    // A navigation light on the tip.
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: side === 1 ? 0x35ff8a : 0xff4a4a }));
    light.position.set(xt + 0.5, wingY(wing, zt) + 0.0, zt + 0.02);
    g.add(light);

    if (side === -1) g.scale.z = -1;
    return g;
  };
  plane.add(makeSide(1), makeSide(-1));

  // Horizontal tail.
  const tail: WingSpec = { z0: 0.2, span: 2.0, rootX: 3.55, sweep: 0.95, rootChord: 1.35, tipChord: 0.55, rootT: 0.1, tipT: 0.07, dihedral: 0.06, twist: 0 };
  const tailGeo = loftWing(tail, white, under);
  for (const side of [1, -1]) {
    const g = new THREE.Group();
    g.position.y = 0.3;
    g.add(new THREE.Mesh(tailGeo, wingMat));
    if (side === -1) g.scale.z = -1;
    plane.add(g);
  }

  // Vertical fin in the livery blue, with the Finders mark on both faces.
  const fin = new THREE.Shape();
  fin.moveTo(2.55, 0.35);
  fin.lineTo(4.85, 0.5);
  fin.lineTo(4.6, 2.5);
  fin.lineTo(3.95, 2.5);
  fin.closePath();
  const finMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), blueMat);
  finMesh.position.z = -0.05;
  plane.add(finMesh);
  const markTex = textTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#ffffff";
    ctx.lineCap = "round";
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(w * 0.44, h * 0.44, w * 0.27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.moveTo(w * 0.64, h * 0.64);
    ctx.lineTo(w * 0.86, h * 0.86);
    ctx.stroke();
  }, 512, 512);
  const markMat = new THREE.MeshStandardMaterial({ map: markTex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const side of [1, -1]) {
    const mk = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), markMat);
    mk.position.set(4.18, 1.38, side * 0.075);
    if (side === -1) mk.rotation.y = Math.PI;
    plane.add(mk);
  }

  // A white strobe at the tail.
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  strobe.position.set(5.0, 0.62, 0);
  strobe.name = "strobe";
  plane.add(strobe);

  return plane;
}

export default function HeroPlane() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the hero simply has no plane
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const globeEl = canvas.closest("section")?.querySelector<HTMLElement>("[data-hero-globe]") ?? null;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.9;
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-6, 10, 8);
    scene.add(sun, new THREE.HemisphereLight(0xdfeaff, 0x3a4a78, 0.6));

    const FOV = 24;
    const DIST = 80;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
    camera.position.set(0, 0, DIST);

    const mover = new THREE.Group(); // position and heading along the path
    const tilt = new THREE.Group(); // how we see the plane: from above and in front
    const model = buildPlane();
    model.position.x = 0;
    tilt.add(model);
    mover.add(tilt);
    scene.add(mover);
    const strobe = model.getObjectByName("strobe") as THREE.Mesh;

    let w = 1;
    let h = 1;
    const resize = () => {
      w = canvas.clientWidth || 1;
      h = canvas.clientHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);

    let visible = true;
    const view = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    view.observe(canvas);

    const start = performance.now() - FLIGHT_SECONDS * 1000 * 0.16;
    let frame = 0;
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (!visible || document.hidden) return;
      const t = (((now - start) / 1000) % FLIGHT_SECONDS) / FLIGHT_SECONDS;
      const th = Math.PI * t;

      // The half circle, in pixels from the middle of this canvas (y up). On a wide screen it spans
      // the hero. On a narrow one the hero is tall, so the arc is anchored to the globe instead.
      const worldH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const wpp = worldH / h;
      let px: number, py: number, rx: number, ry: number;
      const globe = globeEl && w < 1000 ? globeEl.getBoundingClientRect() : null;
      if (globe) {
        const me = canvas.getBoundingClientRect();
        rx = w * 0.62;
        ry = globe.height * 0.58;
        px = globe.left + globe.width / 2 - (me.left + w / 2) + rx * Math.cos(th);
        py = me.top + h / 2 - (globe.top + globe.height * 0.78) + ry * Math.sin(th);
      } else {
        rx = w * 0.58;
        ry = Math.min(h * 0.5, w * 0.4);
        px = rx * Math.cos(th);
        py = -0.3 * h + ry * Math.sin(th); // up from the middle of the hero
      }
      mover.position.set(px * wpp, py * wpp, 0);

      // Heading follows the path, eased so the nose never points straight up or down.
      const phi = Math.atan2(-ry * Math.cos(th), rx * Math.sin(th));
      mover.rotation.z = phi * 0.62;

      // Size: about a fifth of the hero width, between 170 and 330 px, a little larger at the top.
      const lengthPx = (globe ? Math.min(260, Math.max(130, w * 0.36)) : Math.min(330, Math.max(170, w * 0.21))) * (0.92 + 0.14 * Math.sin(th));
      mover.scale.setScalar((lengthPx * wpp) / LENGTH);

      // A view from above and in front, with a gentle bank and bob.
      tilt.rotation.set(0.5 + 0.05 * Math.sin(now / 900), 0.55, 0.0, "YXZ");
      tilt.rotation.x += 0.12 * Math.cos(th);

      strobe.visible = Math.floor(now / 520) % 4 === 0;
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => {
          (m as THREE.MeshStandardMaterial).map?.dispose?.();
          m.dispose();
        });
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="hero-plane pointer-events-none absolute inset-0 z-[1] size-full motion-reduce:hidden" />;
}

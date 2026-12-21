export type Point = { x: number; y: number };
export type Way = { w: number; h: number; d: string; /** Points along the road, each STEP further. */ line: Float32Array; /** How far along the road each stop is, the finish last. */ stops: number[]; total: number };
export const STEP = 6;
const EDGE = 38;
const TURN = 66;

/** Draws a line and measures it at the same time. Asking the browser to measure it takes seconds. */
class Pen {
  d = "";
  total = 0;
  private spots: number[] = [];
  constructor(private x: number, private y: number) {
    this.d = `M${x} ${y}`;
    this.spots.push(x, y, 0);
  }
  private to(x: number, y: number) {
    this.total += Math.hypot(x - this.x, y - this.y);
    [this.x, this.y] = [x, y];
    this.spots.push(x, y, this.total);
  }
  line(x: number, y: number) {
    this.d += `L${x} ${y}`;
    this.to(x, y);
  }
  curve(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
    this.d += `C${ax} ${ay} ${bx} ${by} ${x} ${y}`;
    const [sx, sy] = [this.x, this.y];
    const parts = Math.max(8, Math.ceil((Math.hypot(ax - sx, ay - sy) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by)) / 5));
    for (let i = 1; i <= parts; i++) {
      const t = i / parts;
      const u = 1 - t;
      const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      this.to(a * sx + b * ax + c * bx + e * x, a * sy + b * ay + c * by + e * y);
    }
  }
  /** A round corner from here to there, by way of the point where the two roads would meet. */
  corner(mx: number, my: number, x: number, y: number) {
    this.curve(this.x + ((mx - this.x) * 2) / 3, this.y + ((my - this.y) * 2) / 3, x + ((mx - x) * 2) / 3, y + ((my - y) * 2) / 3, x, y);
  }
  even() {
    const line = new Float32Array((Math.floor(this.total / STEP) + 1) * 2);
    const s = this.spots;
    let n = 3;
    for (let i = 0; i < line.length / 2; i++) {
      while (n < s.length - 3 && s[n + 2] < i * STEP) n += 3;
      const k = (i * STEP - s[n - 1]) / (s[n + 2] - s[n - 1] || 1);
      line[i * 2] = s[n - 3] + (s[n] - s[n - 3]) * k;
      line[i * 2 + 1] = s[n - 2] + (s[n + 1] - s[n - 2]) * k;
    }
    return line;
  }
}

/** One line through every stop: along a row, round the bend, and back along the next. */
export function drawWay(area: { w: number; h: number; left: number; right: number }, rows: Point[][], end: Point, phone: boolean): Way {
  const stops: number[] = [];
  let pen: Pen;
  if (phone) {
    let last = { x: rows[0][0].x, y: 34 };
    pen = new Pen(last.x, last.y);
    for (const to of [...rows.map((r) => r[0]), end]) {
      const mid = (last.y + to.y) / 2;
      pen.curve(last.x, mid, to.x, mid, to.x, to.y);
      stops.push(pen.total);
      last = to;
    }
  } else {
    pen = new Pen(area.left + EDGE, 48);
    [...rows, [end]].forEach((row, r) => {
      const dir = r % 2 ? -1 : 1;
      const [from, to] = dir > 0 ? [area.left + EDGE, area.right - EDGE] : [area.right - EDGE, area.left + EDGE];
      pen.line(from, row[0].y - TURN);
      pen.corner(from, row[0].y, from + dir * TURN, row[0].y);
      row.forEach((p, i) => {
        const before = row[i - 1];
        const mid = before && (before.x + p.x) / 2;
        if (before) pen.curve(mid, before.y, mid, p.y, p.x, p.y);
        else pen.line(p.x, p.y);
        stops.push(pen.total);
      });
      const y = row[row.length - 1].y;
      if (r < rows.length) {
        pen.line(to - dir * TURN, y);
        pen.corner(to, y, to, y + TURN);
      }
    });
  }
  return { w: area.w, h: area.h, d: pen.d, line: pen.even(), stops, total: pen.total };
}

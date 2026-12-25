import type { Point, Sun } from "./types";

export const DAY = 1440;
export const K_MIN = 2000;
export const K_MAX = 6500;
export const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export const hhmm = (t: number) => {
  const m = ((Math.round(t) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export function dayLabel(days: number[]): string {
  const d = [...days].sort((a, b) => a - b);
  if (!d.length) return "No days yet";
  if (d.length === 7) return "Every day";
  if (d.length > 2 && d[d.length - 1] - d[0] === d.length - 1) return `${WD[d[0]]} to ${WD[d[d.length - 1]]}`;
  const names = d.map((i) => WD[i]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} ${h === 1 ? "hour" : "hours"}`;
}

/** "07:30", "Sunset", "30 min before sunset". */
export function pointTime(p: Point): string {
  if (p.at === "time") return hhmm(p.minutes);
  if (!p.minutes) return p.at === "sunrise" ? "Sunrise" : "Sunset";
  return `${duration(Math.abs(p.minutes))} ${p.minutes < 0 ? "before" : "after"} ${p.at}`;
}

/** Minutes after midnight today for each point. The same rules as resolve() in curve.py. */
export function resolve(points: Point[], sun: Sun): number[] {
  let lowest = 0;
  return points.map((p, i) => {
    let t = p.minutes;
    if (p.at !== "time") {
      const event = (p.at === "sunrise" ? sun.rise : sun.set) ?? (p.at === "sunrise" ? 360 : 1080);
      const highest = points.slice(i + 1).find((q) => q.at === "time")?.minutes ?? DAY - 1;
      t = Math.min(Math.max(event + p.minutes, lowest), highest);
    }
    lowest = t;
    return t;
  });
}

/** Fixed times on both sides of a point: what its own fixed time has to stay between. */
export function fixedBounds(points: Point[], i: number): [number, number] {
  const before = points.slice(0, i).filter((p) => p.at === "time").pop();
  const after = points.slice(i + 1).find((p) => p.at === "time");
  return [before ? before.minutes + 1 : 0, after ? after.minutes - 1 : DAY - 1];
}

export interface Sample {
  t: number;
  v: number;
  k: number;
}

/** One day of a group, running on into itself on both sides. */
export function samples(points: Point[], sun: Sun): Sample[] {
  const times = resolve(points, sun);
  const day = points.map((p, i) => ({ t: times[i], v: p.v, k: p.k }));
  if (!day.length) return [];
  const last = day[day.length - 1];
  return [{ ...last, t: last.t - DAY }, ...day, { ...day[0], t: day[0].t + DAY }];
}

export function valueAt(s: Sample[], t: number, key: "v" | "k", fade: boolean): number {
  let i = 0;
  while (i < s.length - 1 && s[i + 1].t <= t) i++;
  const a = s[i];
  const b = s[i + 1];
  if (!b || !fade || t < a.t) return a[key];
  return a[key] + ((b[key] - a[key]) * (t - a.t)) / (b.t - a.t);
}

/** SVG path in a 1440 by 100 box; y turns a value into 0 (top) to 100. */
export function path(s: Sample[], key: "v" | "k", y: (value: number) => number, fade: boolean): string {
  if (!s.length) return "M0 0";
  const inside = s.filter((p) => p.t >= 0 && p.t <= DAY);
  const f = (n: number) => +n.toFixed(2);
  let d = `M0 ${f(y(valueAt(s, 0, key, fade)))}`;
  for (const p of inside) d += fade ? ` L${f(p.t)} ${f(y(p[key]))}` : ` H${f(p.t)} V${f(y(p[key]))}`;
  return fade ? `${d} L${DAY} ${f(y(valueAt(s, DAY, key, fade)))}` : `${d} H${DAY}`;
}

export const kelvinY = (k: number) => 100 - (clamp(k, K_MIN, K_MAX) - K_MIN) / ((K_MAX - K_MIN) / 100);

// sky colours by the sun's height in degrees: night, dusk, the horizon, day, high sun
const SKY: Record<"dark" | "light", number[][]> = {
  dark: [[-14, 14, 18, 32], [-6, 34, 38, 78], [-1, 112, 66, 58], [4, 92, 92, 100], [12, 40, 98, 132], [60, 62, 138, 178]],
  light: [[-14, 190, 200, 224], [-6, 208, 206, 232], [-1, 250, 212, 184], [4, 250, 232, 208], [12, 214, 236, 250], [60, 176, 222, 250]],
};

export function sky(sun: Sun, dark: boolean): string {
  const stops = SKY[dark ? "dark" : "light"];
  const color = (height: number) => {
    const h = clamp(height, -14, 60);
    let i = 1;
    while (h > stops[i][0]) i++;
    const [a, b] = [stops[i - 1], stops[i]];
    const f = (h - a[0]) / (b[0] - a[0]);
    return `rgb(${[1, 2, 3].map((c) => Math.round(a[c] + (b[c] - a[c]) * f)).join(",")})`;
  };
  const n = sun.height.length - 1;
  return `linear-gradient(90deg, ${sun.height.map((h, i) => `${color(h)} ${((i / n) * 100).toFixed(2)}%`).join(", ")})`;
}

export const kelvinSky = (dark: boolean) =>
  dark ? "linear-gradient(#2a4258, #2c2c2e 50%, #573c1a)" : "linear-gradient(#cfe4fb, #f6f4f0 50%, #fcd9ab)";

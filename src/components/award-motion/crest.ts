import { ease, pop, oval, path, star, glyph, tau, type Brush } from "./draw";

// All shapes use a 480-unit stage. The background and title scale independently.
const ink = "#291348",
  honey = "#ff970f",
  gold = "#ffda38",
  light = "#fff7a4";
function crown(c: Brush, t: number) {
  const drop = pop((t - 1.08) / 0.49);
  if (drop <= 0) return;
  c.save();
  c.translate(-30, -125 - 120 * (1 - drop));
  c.rotate(-0.27 + 0.6 * (1 - drop));
  c.scale(drop, drop);
  path(
    c,
    "M-59 -50 L-30 -30 L0 -66 L30 -30 L59 -50 L46 2 Q0 16 -46 2 Z",
    ink,
    11,
  );
  path(
    c,
    "M-59 -50 L-30 -30 L0 -66 L30 -30 L59 -50 L46 2 Q0 16 -46 2 Z",
    honey,
  );
  path(
    c,
    "M-59 -50 L-30 -30 L0 -66 L30 -30 L59 -50 L40 -11 Q0 -3 -42 -11 Z",
    gold,
  );
  path(c, "M-26 -21 L0 -66 L-8 -14 L-24 -14Z", light);
  for (const x of [-59, 0, 59]) {
    const y = x ? -50 : -66;
    oval(c, x, y, 10, 10, ink);
    oval(c, x, y, 6, 6, light);
  }
  star(c, 0, -23, 14, "#d50875", 4, 0.62);
  star(c, 3, -26, 5, "#ffd2fe");
  c.restore();
}
export function paintCrest(c: Brush, icon: string, t: number, unit: number) {
  const [night, glow, accent] = ["#301551", "#8544db", "#ffcb59"];
  const { width: w, height: h } = c.canvas;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h * 0.42);
  c.scale(unit, unit);
  c.lineJoin = "round";
  c.lineCap = "round";
  const bg = c.createRadialGradient(0, 0, 5, 0, 0, 540);
  bg.addColorStop(0, glow);
  bg.addColorStop(0.64, night);
  bg.addColorStop(1, "#0e0926");
  const reach = Math.max(w, h) / unit;
  c.fillStyle = bg;
  c.fillRect(-reach, -reach, 2 * reach, 2 * reach);
  c.save();
  c.rotate(t * 0.115);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    const len = (i % 2 ? 450 : 355) * ease(t / 0.9);
    c.fillStyle = "#ffffff0b";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(len, -28);
    c.lineTo(len, 28);
    c.fill();
  }
  c.restore();
  const burst = ease((t - 0.75) / 1.55);
  for (let i = 0; i < 100; i++) {
    const a = i * 2.4,
      r = 225 + ((i * 79) % 631);
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    const brightness = 0.55 + 0.45 * Math.sin(t * 4 + i);
    star(c, x, y, 2 + (i % 6) * brightness, i % 3 ? accent : "#fff");
  }
  for (let i = 0; i < 3; i++) {
    const r = 172 + i * 19;
    c.save();
    c.rotate(t * (i === 1 ? -0.7 : 0.5) + i * 4.8);
    c.strokeStyle = accent + "88";
    c.lineWidth = i === 2 ? 2 : 4;
    c.beginPath();
    c.arc(0, 0, r, 0.12, 4.2 * ease(t / 0.9));
    c.stroke();
    star(c, r * Math.cos(0.12), r * Math.sin(0.12), 10, "#fff");
    c.restore();
  }
  c.save();
  const p = pop(t / 0.63);
  c.translate(0, (1 - p) * 134 + Math.sin(4 * t) * 4);
  c.scale(p, p);
  star(c, 0, 0, 158, honey, 16, 0.85);
  oval(c, 0, 0, 128, 128, gold);
  oval(c, 0, 0, 114, 114, ink);
  glyph(c, icon, 0, 0, 125);
  crown(c, t);
  c.restore();
  if (burst > 0)
    for (let i = 0; i < 68; i++) {
      const a = i * 2.4,
        r = (218 + ((i * 23) % 310)) * burst;
      c.save();
      c.translate(Math.cos(a) * r, Math.sin(a) * r + 85 * burst * burst);
      c.rotate(a + burst * 6);
      c.fillStyle = [accent, "#ff6e9a", light, "#ab97ff"][i % 4];
      c.fillRect(-4, -6, 8 * Math.cos(t * 6 + i), 12);
      c.restore();
    }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 - 0.57,
      rad = 147 + 15 * Math.sin(i);
    star(
      c,
      Math.cos(a) * rad,
      Math.sin(a) * rad,
      23 * Math.max(0, Math.sin(t * 5 - i * 2)),
      "white",
    );
  }
  c.restore();
}

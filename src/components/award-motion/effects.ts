import { clamp, ease, flare, star, tau, type Brush } from "./draw";

// Coordinates follow the two compositions on 480x270 and 270x480 canvases.
type Effect = (c: Brush, t: number, portrait: boolean) => void;
const pulse = (t: number, center: number, width: number) =>
  clamp(1 - Math.abs(t - center) / width);
const amber = "#ff991b";

function ring(
  c: Brush,
  x: number,
  y: number,
  r: number,
  phase: number,
  color: string,
) {
  if (phase <= 0 || phase >= 1) return;
  c.save();
  c.globalAlpha = 1 - phase;
  c.strokeStyle = color;
  c.lineWidth = 2 * (1 - phase);
  c.beginPath();
  const radius = r * ease(phase);
  c.ellipse(x, y, radius, radius * 0.19, 0, 0, tau);
  c.stroke();
  c.restore();
}

const world: Effect = (c, t, portrait) => {
  const x = portrait ? 135 : 240,
    y = portrait ? 154 : 69;
  // Blocks spiral out of the crystal and settle along the floating island.
  for (let i = 0; i < 18; i++) {
    const u = clamp((t - 0.05 - i * 0.063) / 1.08);
    if (u === 0 || u === 1) continue;
    const spin = i * 2.4 + u * 5;
    const end = (i % 2 ? 1 : -1) * (12 + ((i * 29) % 96));
    const px = x + end * u + Math.sin(spin) * 54 * Math.sin(Math.PI * u);
    const py =
      y +
      (portrait ? 94 : 77) * u * u -
      25 * Math.sin(u * Math.PI) +
      9 * Math.cos(spin) * u;
    const size = (3 + (i % 4)) * Math.sin(Math.PI * u);
    c.beginPath();
    for (let j = 0; j < 4; j++) {
      const a = spin + (j * tau) / 4;
      const vx = px + size * Math.cos(a),
        vy = py + size * 0.46 * Math.sin(a);
      const nx = px - size * Math.sin(a),
        ny = py + size * 0.46 * Math.cos(a);
      c.moveTo(vx, vy);
      c.lineTo(nx, ny);
      c.lineTo(nx, ny + size);
      c.lineTo(vx, vy + size);
    }
    c.lineWidth = 0.65;
    c.strokeStyle = "#b486ff";
    c.stroke();
    flare(c, px, py, 8 * pulse(u, 0.9, 0.1), "#e594ff");
  }
  for (const s of [-1, 1]) {
    const a = 2.7 * t + (s * Math.PI) / 2;
    flare(
      c,
      x + Math.cos(a) * 73,
      y + Math.sin(a) * 16 - Math.cos(a) * 14,
      9,
      "#ffaaff",
    );
  }
  flare(c, x, y, 10 + 33 * pulse(t, 0.36, 0.33), "#bf51ff");
  const base = portrait ? 235 : 130;
  flare(c, x, base, 35 * pulse(t, 1.52, 0.42), "#ec84ff");
  ring(c, x, base, 115, t - 1.42, "#ffe3ff");
};

const gold: Effect = (c, t, portrait) => {
  const x = portrait ? 135 : 240,
    y = portrait ? 184 : 88,
    anvil = portrait ? 254 : 163;
  const hit = t - 0.48;
  ring(c, x, anvil, 128, hit, amber);
  flare(c, x, anvil, 65 * pulse(hit, 0.05, 0.22), amber);
  for (let i = 0; i < 92; i++) {
    const u = hit - (i % 8) * 0.025;
    if (u <= 0 || u > 1.55) continue;
    const vx = (i % 2 ? 1 : -1) * (35 + ((i * 47) % 146)),
      vy = 40 + ((i * 61) % 196);
    const px = x + vx * u,
      py = anvil - vy * u + 154 * u * u;
    if (py > anvil + 26) continue;
    c.globalAlpha = clamp(1.55 - u);
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px - vx * 0.023, py + (vy - 308 * u) * 0.023);
    c.lineWidth = 0.45 + (i % 3) * 0.25;
    c.strokeStyle = i % 3 ? amber : "#fff69d";
    c.stroke();
  }
  c.globalAlpha = 1;
  const r = portrait ? 61 : 68;
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.clip();
  const sweep = x - r * 1.6 + 3.2 * r * clamp((t - 0.68) / 1.17);
  const gleam = c.createLinearGradient(sweep - 25, y - 10, sweep + 25, y + 10);
  gleam.addColorStop(0, "#ffcf6500");
  gleam.addColorStop(0.5, "#ffdc7777");
  gleam.addColorStop(1, "#ffcf6500");
  c.fillStyle = gleam;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  flare(c, x, y - 37, 25 * pulse(t, 1.36, 0.28), "#ffe94f");
  flare(c, x + r * 0.76, y - r * 0.61, 18 * pulse(t, 1.73, 0.26), amber);
};

const puzzle: Effect = (c, t, portrait) => {
  const x = portrait ? 136 : 240,
    y = portrait ? 191 : 100;
  // Trace each curved joint from its jewel towards the central lock.
  for (let i = 0; i < 4; i++) {
    const u = clamp((t - 0.08 - i * 0.18) / 0.96);
    const r = i % 2 ? 80 : 71;
    c.save();
    c.translate(x, y);
    c.rotate((i * tau) / 4);
    flare(c, 0, -r, 16 * pulse(u, 0.08, 0.23), "#36ffe4");
    if (u > 0) {
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(0, -42);
      c.bezierCurveTo(25, -54, 25, -13, 0, -24);
      c.lineTo(0, 0);
      c.setLineDash([u * (r + 29), 150]);
      c.globalAlpha = clamp((2.35 - t) * 1.5);
      c.lineWidth = 5;
      c.strokeStyle = "#19d8ff55";
      c.stroke();
      c.lineWidth = 1.35;
      c.strokeStyle = "#bafffa";
      c.stroke();
    }
    c.restore();
  }
  flare(c, x, y, 4 + 48 * pulse(t, 1.53, 0.39), "#44ffff");
  ring(c, x, y + 87, 102, t - 1.5, "#48f1ff");
  for (let i = 0; i < 32; i++) {
    const u = (i * 0.397 + t * 0.33) % 1;
    c.globalAlpha = 0.5 * Math.sin(Math.PI * u);
    c.strokeStyle = "#bffaff";
    c.lineWidth = 0.55;
    c.beginPath();
    c.arc(
      x + (i % 2 ? 1 : -1) * (86 + ((i * 7) % 43)) + Math.sin(i + t * 4) * 4,
      y + 92 - u * 224,
      1 + (i % 3) * 0.7,
      0,
      tau,
    );
    c.stroke();
  }
};

const cup: Effect = (c, t, portrait) => {
  const x = portrait ? 135 : 240,
    y = portrait ? 107 : 21;
  flare(c, x, y, 4 + 48 * pulse(t, 0.63, 0.54), "#ffcc48");
  flare(c, x, y + (portrait ? 43 : 48), 25 * pulse(t, 1.15, 0.42), "#2acbff");
  for (const s of [-1, 1]) {
    const u = clamp((t - 0.75) / 0.85);
    flare(
      c,
      x + s * (65 + u * 53),
      y + 17 - 33 * u,
      17 * Math.sin(Math.PI * u),
      amber,
    );
  }
  c.globalCompositeOperation = "source-over";
  for (let i = 0; i < 72; i++) {
    const u = t - 0.28 - (i % 13) * 0.058;
    if (u < 0) continue;
    const px =
      x +
      (i % 2 ? 1 : -1) * (22 + ((i * 47) % 184) * ease(u * 0.69)) +
      Math.sin(i + u * 5) * 9;
    const py = y + 105 * u * u - (60 + ((i * 37) % 155)) * u;
    if (py > y + 185 || py < 0) continue;
    c.save();
    c.translate(px, py);
    c.rotate(i + u * 3);
    c.globalAlpha = clamp((185 + y - py) / 42);
    c.fillStyle = i % 3 ? "#ffbb2a" : "#fff7b2";
    c.fillRect(-1, -3, 2.7 * Math.cos(i + u * 7), 6);
    c.restore();
  }
};

const podium: Effect = (c, t, portrait) => {
  const x = portrait ? 135 : 240,
    y = portrait ? 171 : 102;
  const span = portrait ? 146 : 236;
  // Ignite the leading edges, then lift embers off individual feathers.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 96; i++) {
      const f = i / 96,
        u = t - 0.12 - f * 0.91 - (i % 6) * 0.055;
      if (u <= 0 || u > 2) continue;
      const px =
        x +
        side * (16 + f * span + u * (8 + (i % 17))) +
        Math.sin(i + u * 7) * 4 * u;
      const py =
        y -
        (portrait ? 126 : 96) * f * f +
        (i % 6) * 8 -
        u * (26 + ((i * 7) % 47)) -
        20 * u * u;
      c.globalAlpha = clamp((2 - u) * 0.74);
      c.strokeStyle = i % 3 ? "#ff6615" : "#ffdc52";
      c.lineWidth = 0.5 + (i % 4) * 0.3;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px - side * 1.6, py + 3 + u * 3);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (let j = 0; j < 4; j++) {
      const u = clamp((t - 0.1 - j * 0.13) / 0.97);
      flare(
        c,
        x + side * (18 + span * u),
        y + j * 10 - (portrait ? 130 : 100) * u * u,
        22 * Math.sin(Math.PI * u),
        amber,
      );
    }
  }
  flare(
    c,
    x - (portrait ? 15 : 17),
    portrait ? 105 : 45,
    13 * pulse(t, 1.48, 0.29),
    amber,
  );
};

const constellation: Effect = (c, t, portrait) => {
  const x = portrait ? 135 : 240,
    y = portrait ? 173 : 69;
  const points = portrait
    ? [
        [0, 103],
        [34, 77],
        [59, 89],
        [91, 53],
        [51, 38],
        [34, 77],
      ]
    : [
        [71, 69],
        [100, 39],
        [130, 53],
        [161, 19],
        [113, 14],
        [100, 39],
      ];
  flare(c, x, y, 6 + 34 * pulse(t, 0.46, 0.38), "#30ffe0");
  for (const side of [-1, 1]) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i];
      const u = clamp((t - 0.24 - i * 0.26) / 0.26);
      if (!u) continue;
      const px = x + side * (ax + (bx - ax) * u),
        py = ay + (by - ay) * u;
      c.strokeStyle = "#82daffaf";
      c.lineWidth = 0.75;
      c.beginPath();
      c.moveTo(x + side * ax, ay);
      c.lineTo(px, py);
      c.stroke();
      flare(c, px, py, 6 + 6 * Math.sin(Math.PI * u), "#6efbff");
    }
  }
  const lights = portrait
    ? [
        [63, 270],
        [145, 314],
        [198, 238],
        [245, 230],
      ]
    : [
        [99, 140],
        [273, 186],
        [368, 94],
        [440, 85],
      ];
  for (const [i, [px, py]] of lights.entries()) {
    flare(c, px, py, 17 * pulse(t, 1.68 + i * 0.31, 0.4), "#ffd14b");
  }
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4;
    const r = (t - 0.32) * ((i % 5) * 7 + 24);
    if (r > 0)
      star(
        c,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        1.8 * pulse(t, 1.32, 1.1),
        "#ffc453",
      );
  }
};

export const effects = {
  world,
  gold,
  puzzle,
  cup,
  podium,
  star: constellation,
};

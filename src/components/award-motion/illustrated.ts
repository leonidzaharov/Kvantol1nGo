import { clamp, ease, star, flare, type Brush } from "./draw";
import { effects } from "./effects";
import type { Scene } from "./motion";

// Coordinates of the inlay, gems and eye in each painting, in source pixels.
const wide = {
  x: 830,
  y: 369,
  rx: 309,
  ry: 294,
  gems: [
    [838, 40],
    [458, 356],
    [1204, 355],
  ],
  eye: [769, 238],
  falls: [
    [192, 258, 217, 22],
    [1440, 164, 125, 16],
    [1536, 319, 119, 31],
  ],
};
const tall = {
  x: 464,
  y: 606,
  rx: 296,
  ry: 312,
  gems: [
    [473, 234],
    [108, 602],
    [826, 602],
  ],
  eye: [413, 483],
  falls: [
    [27, 419, 265, 13],
    [907, 375, 221, 12],
  ],
};

function python(c: Brush, t: number, portrait: boolean) {
  const art = portrait ? tall : wide;
  const progress = clamp((t - 0.05) / 1.07);
  const light = Math.sin(progress * Math.PI);
  c.lineCap = "round";
  for (const direction of [-1, 1]) {
    const angle = -Math.PI / 2 + direction * 2.2 * (1 - progress);
    const end = angle + direction * Math.min(0.52, progress * 2.2);
    c.beginPath();
    c.ellipse(art.x, art.y, art.rx, art.ry, 0, angle, end, direction < 0);
    c.globalAlpha = light;
    c.lineWidth = 7;
    c.strokeStyle = "#ffaf33";
    c.stroke();
    c.lineWidth = 24;
    c.strokeStyle = "#e88a3938";
    c.stroke();
    flare(
      c,
      art.x + art.rx * Math.cos(angle),
      art.y + art.ry * Math.sin(angle),
      80,
      "#ffb438",
    );
  }
  for (const [i, [x, y]] of art.gems.entries()) {
    const u = t - (i === 0 ? 1.12 : 0.45);
    c.globalAlpha = 1;
    flare(c, x, y, Math.max(0, 1 - Math.abs(u) * 2.8) * 106 + 8, "#41ffe6");
  }
  flare(
    c,
    art.eye[0],
    art.eye[1],
    40 * Math.max(0, 1 - Math.abs(t - 1.42) * 5),
    "#ff9b0a",
  );
  // Narrow streams catch the light as they fall between the cliffs.
  for (const [x, y, height, spread] of art.falls) {
    for (let i = 0; i < 12; i++) {
      const phase = (i * 0.421 + t * (0.8 + (i % 5) * 0.13)) % 1;
      const px = x + Math.sin(i * 2.3) * spread - phase * 7;
      const py = y + phase * height;
      c.globalAlpha = Math.sin(phase * Math.PI) * 0.29;
      c.strokeStyle = "#83fbff";
      c.lineWidth = 1.8 + (i % 3);
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px - 1, py + 11 + (i % 4) * 4);
      c.stroke();
    }
  }
}

type Illustrated = Exclude<Scene, "crest">;
export const paintings = {
  python: ["/awards/python-gate.webp", "/awards/python-gate-tall.webp"],
  world: ["/awards/world.webp", "/awards/world-tall.webp"],
  gold: ["/awards/gold.webp", "/awards/gold-tall.webp"],
  puzzle: ["/awards/puzzle.webp", "/awards/puzzle-tall.webp"],
  cup: ["/awards/cup.webp", "/awards/cup-tall.webp"],
  podium: ["/awards/podium.webp", "/awards/podium-tall.webp"],
  star: ["/awards/star.webp", "/awards/star-tall.webp"],
} satisfies Record<Illustrated, [string, string]>;

export async function prepareScene(scene: Illustrated) {
  const portrait = innerWidth / innerHeight < 0.88;
  const image = new Image();
  image.src = paintings[scene][portrait ? 1 : 0];
  await image.decode();

  return (c: Brush, t: number) => {
    const { width: w, height: h } = c.canvas;
    // Anchor the artwork and its lighting together when the viewport crops the edges.
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const dx = (w - image.naturalWidth * scale) * 0.5;
    const dy = (h - image.naturalHeight * scale) * (portrait ? 0.32 : 0.24);
    c.drawImage(
      image,
      dx,
      dy,
      image.naturalWidth * scale,
      image.naturalHeight * scale,
    );
    const shade = c.createLinearGradient(0, h * 0.53, 0, h);
    shade.addColorStop(0, "#00151700");
    shade.addColorStop(0.57, "#0015179c");
    shade.addColorStop(1, "#001012e8");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(dx, dy);
    c.scale(scale, scale);
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    if (scene === "python") python(c, t, portrait);
    else {
      c.scale(
        image.naturalWidth / (portrait ? 270 : 480),
        image.naturalHeight / (portrait ? 480 : 270),
      );
      effects[scene](c, t, portrait);
    }
    c.restore();

    const unit = Math.min(w, h) / 850;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 78; i++) {
      const x = w * ((i * 0.618034) % 1) + Math.sin(i + t * 1.6) * 26 * unit;
      const y = h * ((i * 0.2741 + 1.5 - t * (0.045 + 0.018 * (i % 4))) % 1);
      // The face and lettering stay clear.
      if (Math.abs(x - w / 2) < w * 0.23 && y < h * 0.54) continue;
      c.globalAlpha =
        (0.28 + 0.72 * Math.sin(i + 2.6 * t) ** 2) * (y > h * 0.7 ? 0.35 : 1);
      star(
        c,
        x,
        y,
        unit * (2 + (i % 6)),
        i % 4 ? "#ffbb57" : "#4fffee",
        4,
        0.36,
      );
    }
    c.restore();
    const reveal = 1 - ease(t / 1.1);
    if (reveal > 0) {
      const shadow = c.createRadialGradient(
        w / 2,
        h * 0.33,
        h * 0.1,
        w / 2,
        h * 0.33,
        Math.max(w, h) * 0.69,
      );
      shadow.addColorStop(0, "#04202911");
      shadow.addColorStop(1, "#001419");
      c.save();
      c.globalAlpha = reveal;
      c.fillStyle = shadow;
      c.fillRect(0, 0, w, h);
      c.restore();
    }

    // The two strokes race along the whole viewport and meet below the title.
    const margin = Math.max(9, Math.min(w, h) * 0.022);
    const corner = margin * 1.25;
    const length = w + h - 4 * margin;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(w / 2, 0);
      c.scale(side, 1);
      const right = w * 0.5 - margin,
        bottom = h - margin;
      c.lineWidth = Math.max(1, unit * 1.55);
      c.strokeStyle = "#ffe18bce";
      c.beginPath();
      c.moveTo(0, margin);
      c.lineTo(right - corner, margin);
      c.lineTo(right, margin + corner);
      c.lineTo(right, bottom - corner);
      c.lineTo(right - corner, bottom);
      c.lineTo(0, bottom);
      c.setLineDash([length * ease((t - 0.43) / 1.55), length]);
      c.stroke();
      c.setLineDash([]);
      for (const y of [margin + corner / 3, bottom - corner / 3]) {
        star(c, right - corner / 3, y, corner * 0.44, "#ffc962", 4, 0.54);
        star(c, right - corner / 3, y, corner * 0.28, "#156e6d", 4, 0.54);
      }
      c.restore();
    }
    flare(
      c,
      w / 2,
      h - margin,
      unit * 48 * Math.max(0, 1 - Math.abs(t - 1.78) * 3),
      "#ffcf60",
    );
    star(c, w / 2, h - margin, margin * 0.64, "#fbd374", 4, 0.54);
  };
}

// Pixel rig in a 48 by 48 grid. All outlines, wings and expressions are drawn locally.
export function drawBug(
  canvas: HTMLCanvasElement,
  time = 0,
  pose: "rest" | "fly" | "wave" = "rest",
) {
  const ctx = canvas.getContext("2d")!;
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 48, 48);
  const ink = "#1c0736",
    dk = "#37095d",
    purple = "#64189a",
    violet = "#ac3ce8",
    red = "#f00a57",
    rose = "#ff6588",
    wine = "#ad064f",
    shade = "#ce9bfc",
    snow = "#f5eaff",
    white = "#ffffff",
    eye = "#51ffdf";
  function box(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    c: string,
    edge = 0,
  ) {
    if (edge) oval(x, y, w + edge, h + edge, ink);
    for (let j = -h; j < h; j++) {
      const dx = Math.round(w * Math.sqrt(1 - ((j + 0.5) / h) ** 2));
      box(x - dx, y + j, dx * 2, 1, c);
    }
  }
  function line(
    x: number,
    y: number,
    x1: number,
    y1: number,
    w: number,
    c: string,
  ) {
    const n = Math.max(Math.abs(x1 - x), Math.abs(y1 - y), 1);
    for (let j = 0; j <= n; j++)
      box(x + ((x1 - x) * j) / n, y + ((y1 - y) * j) / n, w, w, c);
  }
  function mirror(f: (side: number) => void) {
    f(1);
    ctx.save();
    ctx.translate(48, 0);
    ctx.scale(-1, 1);
    f(-1);
    ctx.restore();
  }
  const fly = pose === "fly",
    wave = pose === "wave",
    fast = Math.floor(time * 18) % 3;
  const tick = Math.sin((Math.floor(time * 12) / 12) * 9);
  const bounce = wave ? Math.round(tick) : 0;
  const blink = wave && time > 0.55 && time < 0.68;
  mirror((side) => {
    const y = fly ? [17, 21, 26][fast] : 31;
    if (fly) {
      oval(9, y, 8, 4, "#94feff", 1);
      oval(8, y - 1, 6, 2, white);
      line(5, y + 1, 12, y + 2, 1, "#8bd2ef");
    }
    oval(12, fly ? 27 : 32, 5, 6, wine, 1);
    oval(11, fly ? 25 : 30, 4, 4, red);
    box(8, fly ? 23 : 28, 2, 3, rose);
    if (wave || fly) {
      const x = wave && side < 0 ? 4 + Math.round(tick * 2) : 5;
      const hand = wave && side < 0 ? 18 + bounce : fly ? 31 + fast : 29;
      line(11, 31, x, hand, 4, ink);
      line(11, 31, x + 1, hand + 1, 2, purple);
      oval(x + 2, hand, 3, 3, purple, 1);
      box(x, hand - 2, 4, 1, violet);
      box(x, hand - 2, 1, 2, shade);
      oval(17, 39, 4, 3, ink, 1);
      box(14, 38, 7, 2, red);
      box(15, 37, 5, 1, snow);
    }
  });
  oval(24, 30, 15, 10, dk, 1);
  ctx.save();
  ctx.translate(0, bounce);
  oval(24, 25, 14, 12, ink, 1);
  // beard with stepped tip
  for (let j = 0; j <= 13; j++) {
    const w = [12, 13, 13, 13, 12, 11, 11, 9, 8, 7, 5, 4, 3, 1][j];
    box(24 - w - 1, 29 + j, 2 * w + 2, 2, ink);
    box(24 - w, 29 + j, 2 * w, 1, shade);
    if (w > 2) box(25 - w, 29 + j, w * 2 - 3, 1, snow);
    if (w > 4 && j < 9) box(27 - w, 29 + j, w * 2 - 6, 1, white);
  }
  box(22, 40, 4, 1, snow);
  // Cap
  oval(25, 14, 13, 10, wine, 1);
  oval(24, 13, 11, 9, red);
  line(25, 4, 34, 10, 5, ink);
  line(25, 5, 34, 11, 4, red);
  box(24, 8, 8, 4, red);
  line(18, 9, 23, 6, 2, rose);
  box(16, 11, 3, 2, rose);
  const py = 12 + Math.round(tick * (wave || fly ? 2 : 1));
  oval(40, py, 5, 6, shade, 1);
  oval(40, py - 1, 5, 5, snow);
  oval(40, py - 2, 4, 4, white);
  box(15, 18, 18, 6, ink);
  for (let x = 10; x < 38; x++) {
    const y = 14 + Math.round(Math.pow((x - 23.5) / 6, 2));
    box(x - 1, y - 1, 3, 7, ink);
    box(x, y, 1, 5, shade);
  }
  box(15, 18, 18, 6, ink);
  for (let x = 10; x < 38; x++) {
    const y = 14 + Math.round(Math.pow((x - 23.5) / 6, 2));
    box(x, y, 1, 5, shade);
    box(x, y, 1, 4, snow);
    box(x, y, 1, 3, white);
  }
  mirror((side) => {
    const d = Math.round(tick * side) - 2;
    line(17, 17, 14 + d, 10, 3, ink);
    line(14 + d, 10, 11 + d, 9, 3, ink);
    line(18, 16, 15 + d, 11, 1, purple);
    oval(11 + d, 11, 3, 3, dk, 1);
    box(9 + d, 9, 4, 2, purple);
    box(10 + d, 9, 2, 1, violet);
    const x = 17 + (fly ? side : 0);
    if (blink || (wave && side < 0 && time > 1 && time < 1.38)) {
      box(x - 2, 25, 5, 1, eye);
      box(x - 1, 24, 3, 1, eye);
    } else {
      box(x - 2, 22, 5, 5, eye);
      box(x - 1, 22, 3, 1, "#affff6");
      box(x - 1, 23, 2, 2, white);
    }
    // curled moustache
    oval(19, 31, 6, 3, shade);
    oval(19, 30, 6, 2, white);
    box(13, 29, 4, 3, white);
    box(12, 28, 2, 2, white);
    box(20, 28, 3, 2, white);
    box(16, 34, 4, 1, snow);
    box(14, 34, 2, 2, shade);
  });
  box(22, 28, 4, 1, ink);
  box(23, 29, 2, 2, shade);
  box(22, 31, 4, 1, shade);
  box(21, 32, 6, 1, shade);
  box(22, 33, 4, 1, white);
  ctx.restore();
}

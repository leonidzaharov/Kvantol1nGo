export type Brush = CanvasRenderingContext2D;
export const tau = Math.PI * 2;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (v: number) => 1 - (1 - clamp(v)) ** 3;
export function pop(v: number) {
  const t = clamp(v) - 1;
  return 1 + 2.7 * t * t * t + 1.7 * t * t;
}
export function oval(
  c: Brush,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fill();
}
export function path(c: Brush, d: string, color: string, width = 0) {
  const shape = new Path2D(d);
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(shape);
  } else {
    c.fillStyle = color;
    c.fill(shape);
  }
}
export function star(
  c: Brush,
  x: number,
  y: number,
  r: number,
  color: string,
  n = 4,
  ratio = 0.31,
) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 2 * n; i++) {
    const a = (i * Math.PI) / n,
      s = r * (i % 2 ? ratio : 1);
    c.lineTo(x + Math.sin(a) * s, y - Math.cos(a) * s);
  }
  c.closePath();
  c.fill();
}
export function glyph(
  c: Brush,
  text: string,
  x: number,
  y: number,
  size: number,
) {
  c.font =
    size +
    'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#5431ad";
  c.fillText(text, x, y, size * 1.35);
}

export function flare(
  c: Brush,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  if (r < 0.1) return;
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, "#fffde7");
  glow.addColorStop(0.21, color + "a0");
  glow.addColorStop(1, color + "00");
  c.fillStyle = glow;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  star(c, x, y, r * 0.54, "#ffffed", 4, 0.11);
}

"use client";
import { useEffect, useRef } from "react";
import { drawBug } from "./sprite";
export function WinterBug({
  size = 38,
  live = false,
  autoPlay = live,
}: {
  size?: number;
  live?: boolean;
  autoPlay?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const play = useRef(() => {});
  useEffect(() => {
    const badge = ref.current!;
    drawBug(badge);
    if (!live) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup = () => {};
    const run = () => {
      cleanup();
      if (reduced.matches || document.hidden) return;
      const r = badge.getBoundingClientRect();
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      const stage = document.createElement("canvas");
      stage.dataset.effect = "bug-moroz";
      Object.assign(stage.style, {
        position: "fixed",
        inset: "0",
        zIndex: "1000",
        pointerEvents: "none",
        imageRendering: "pixelated",
      });
      stage.width = innerWidth;
      stage.height = innerHeight;
      const c = stage.getContext("2d");
      if (!c) return;
      document.body.append(stage);
      c.imageSmoothingEnabled = false;
      const sprite = document.createElement("canvas");
      sprite.height = sprite.width = 96;
      const start = performance.now();
      badge.style.opacity = "0";
      let id = 0;
      cleanup = () => {
        cancelAnimationFrame(id);
        stage.remove();
        badge.style.opacity = "1";
      };
      const trail: { x: number; y: number; t: number }[] = [];
      const tick = (now: number) => {
        const t = (now - start) / 1000,
          p = Math.max(0, Math.min(1, t / 2.35));
        if (p >= 1) {
          cleanup();
          return;
        }
        const k = Math.min(1, p * 5, (1 - p) * 5);
        const lift = Math.sin((k * Math.PI) / 2);
        const arc = Math.sin(Math.PI * p) ** 3;
        const a =
          x + Math.min(innerWidth * 0.29, 200, innerWidth - x - 67) * arc;
        const b =
          y -
          lift * Math.min(140, y - 63) +
          Math.sin(4 * p * Math.PI) * 24 * lift;
        const w = size + lift * (Math.min(132, innerWidth * 0.29) - size);
        c.clearRect(0, 0, stage.width, stage.height);
        trail.push({ x: a, y: b, t });
        while (trail.length && t - trail[0].t > 0.4) trail.shift();
        for (const point of trail) {
          const dt = t - point.t;
          c.fillStyle = ["#6734df", "#11cdb0", "#fe5587", "#ffbd00"][
            Math.floor(point.t * 32) % 4
          ];
          c.globalAlpha = 1 - dt / 0.4;
          c.fillRect(
            point.x + Math.sin(point.t * 71) * 25,
            point.y + dt * 60 + Math.cos(point.t * 55) * 24,
            6,
            6,
          );
        }
        c.globalAlpha = 1;
        drawBug(sprite, t, p > 0.18 && p < 0.65 ? "fly" : "wave");
        c.save();
        c.translate(a, b);
        c.rotate(0.32 * Math.sin(p * 7) * lift);
        c.drawImage(sprite, -w / 2, -w / 2, w, w);
        c.restore();
        id = requestAnimationFrame(tick);
      };
      id = requestAnimationFrame(tick);
    };
    const auto = autoPlay ? setTimeout(run, 470) : undefined;
    play.current = () => {
      clearTimeout(auto);
      run();
    };
    const cancel = () => {
      clearTimeout(auto);
      cleanup();
    };
    window.addEventListener("scroll", cancel);
    window.addEventListener("resize", cancel);
    document.addEventListener("visibilitychange", cancel);
    reduced.addEventListener("change", cancel);
    return () => {
      cancel();
      window.removeEventListener("scroll", cancel);
      window.removeEventListener("resize", cancel);
      document.removeEventListener("visibilitychange", cancel);
      reduced.removeEventListener("change", cancel);
    };
  }, [live, size, autoPlay]);
  const icon = (
    <canvas
      width={96}
      height={96}
      ref={ref}
      style={{
        width: size,
        height: size,
        imageRendering: "pixelated",
        display: "inline-block",
        verticalAlign: "middle",
      }}
      aria-label="Баг Мороз"
    />
  );
  return live ? (
    <button
      type="button"
      className="cursor-pointer"
      aria-label={autoPlay ? "Баг Мороз. Повторить полёт" : "Повторить полёт жука"}
      onClick={() => play.current()}
    >
      {icon}
    </button>
  ) : (
    icon
  );
}

import type { Award } from "./motion";
import { courseClip, sceneFor } from "./motion";
import { ACHIEVEMENT_RARITY_LABELS } from "@/lib/achievement-rarity";
import styles from "./motion.module.css";

let current: { anchor: HTMLElement; stop: () => void } | undefined;

export function stopAward(anchor: HTMLElement) {
  if (current?.anchor === anchor) current.stop();
}

// В профиле двигается сам значок. Координаты привязаны к кнопке,
// а прозрачный слой не перехватывает нажатия и не обрезается рамкой.
function flyFromBadge(
  anchor: HTMLElement,
  sprite: HTMLElement,
  duration: number,
  signal: AbortSignal,
) {
  const box = anchor.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const image = sprite instanceof HTMLImageElement;
  const compact = anchor.dataset.compact === "true";
  const size = Math.min(innerWidth * 0.5, innerHeight * 0.42, image ? 198 : 182);
  const height = image ? size * sprite.naturalHeight / sprite.naturalWidth : size;
  const gap = box.height / 2 + 12;
  const lift = height / 2 + gap;
  const fitsBelow = innerHeight - y >= height + gap;
  const below = fitsBelow && (compact || y < height + gap + 56);
  const dy = below ? lift : Math.max(-lift, height / 2 + 8 - y);
  const dx = Math.max(size / 2, Math.min(innerWidth - size / 2, x + 96)) - x;
  const scale = (image ? box.width * 1.4 : box.height * 1.8) / size;
  const frame = (offset: number, progress: number, drift = 0) => ({
    offset,
    transform: `translate(-50%, -50%) translate(${dx * progress}px, ${dy * progress + drift}px) scale(${scale + (1 - scale) * progress})`,
    easing: "ease-in-out",
  });
  sprite.className = styles.mini;
  Object.assign(sprite.style, {
    left: x + "px", top: y + "px", width: size + "px", height: height + "px",
  });
  document.body.append(sprite);
  anchor.style.opacity = "0";
  const flight = sprite.animate([
    frame(0, 0),
    frame(0.16, 1),
    frame(0.5, 1, -6),
    frame(0.89, 1),
    frame(1, 0),
  ], { duration, fill: "both" });
  signal.addEventListener("abort", () => {
    flight.cancel();
    anchor.style.removeProperty("opacity");
    sprite.remove();
  });
}

async function clipSource(source: string, signal: AbortSignal) {
  const response = await fetch(source, {
    signal,
    cache: "force-cache",
  });
  if (!response.ok) throw new Error("Award animation unavailable");
  const blob = await response.blob();
  signal.throwIfAborted();
  // Отдельный URL запускает WebP с первого кадра и при повторном клике.
  const url = URL.createObjectURL(blob);
  signal.addEventListener("abort", () => URL.revokeObjectURL(url));
  return url;
}

export function playAward(
  anchor: HTMLElement,
  award: Award,
  automatic: boolean,
  profile = false,
  claim?: () => Promise<boolean>,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clip = courseClip(award.code);
  const scene = profile ? null : sceneFor(award);
  if (
    document.hidden ||
    !anchor.isConnected ||
    (automatic && (reduced.matches || current))
  )
    return;
  current?.stop();

  let dialog: HTMLDialogElement | undefined;
  let frame = 0;
  let ended = false;
  const controller = new AbortController();
  const { signal } = controller;
  function stop() {
    if (ended) return;
    ended = true;
    controller.abort();
    cancelAnimationFrame(frame);
    dialog?.close();
    dialog?.remove();
    if (current?.stop === stop) current = undefined;
  }
  current = { anchor, stop };
  const listen = { signal };
  reduced.addEventListener("change", stop, listen);
  document.addEventListener("visibilitychange", stop, listen);
  window.addEventListener("resize", stop, listen);
  window.addEventListener("pagehide", stop, listen);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") stop();
  }, listen);

  // Вызываем только после загрузки ресурсов. При двух вкладках
  // право первого показа получает та, которая обновила запись.
  async function ready() {
    if (ended || !anchor.isConnected || (claim && !(await claim())) || signal.aborted) {
      stop();
      return false;
    }
    return true;
  }

  function showScene(art: HTMLElement) {
    dialog = document.createElement("dialog");
    dialog.className = styles.stage;
    if (clip) {
      dialog.dataset.clip = clip.name;
      dialog.style.setProperty("--clip-duration", clip.duration + "ms");
    } else if (scene !== "crest") dialog.dataset.gate = "true";
    dialog.setAttribute("aria-label", award.title);
    const copy = document.createElement("div");
    copy.className = styles.copy;
    const label = document.createElement("div");
    label.textContent = ACHIEVEMENT_RARITY_LABELS[award.rarity] + " достижение";
    const title = document.createElement("strong");
    title.textContent = award.title;
    copy.append(label, title);
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть анимацию");
    close.textContent = "×";
    dialog.append(art, copy, close);
    dialog.addEventListener("click", stop, listen);
    dialog.addEventListener("cancel", stop, listen);
    document.body.append(dialog);
    dialog.showModal();
    if (title.offsetHeight + label.offsetHeight > innerHeight * 0.27)
      title.style.fontSize = "min(5vw, 4.5vh)";
  }

  function finishAfter(duration: number) {
    const timer = window.setTimeout(stop, duration);
    signal.addEventListener("abort", () => clearTimeout(timer));
  }

  if (profile) {
    window.addEventListener("scroll", stop, { ...listen, capture: true });
    if (reduced.matches) return stop();
  }

  if (clip) {
    const source = reduced.matches
      ? Promise.resolve(clip.poster)
      : clipSource(clip.animation, signal);
    void source.then(async (src) => {
      if (!(await ready())) return;
      const image = new Image();
      image.alt = "";
      image.dataset.award = clip.name;
      image.addEventListener("error", stop, listen);
      image.addEventListener("load", () => {
        if (profile) flyFromBadge(anchor, image, clip.duration, signal);
        else showScene(image);
        if (!reduced.matches) finishAfter(clip.duration);
      }, listen);
      image.src = src;
    }).catch(stop);
    return;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return stop();
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.award = scene ?? "mini";
  signal.addEventListener("abort", () => {
    canvas.remove();
    canvas.width = canvas.height = 0;
  });

  function render(duration: number, paint: (t: number) => void) {
    if (ended || !anchor.isConnected) {
      stop();
      return;
    }
    const start = performance.now();
    let last = -Infinity;
    const tick = (now: number) => {
      if (ended || !anchor.isConnected || now - start >= duration) {
        stop();
        return;
      }
      if (now - last >= 1000 / 30) {
        last = now - ((now - start) % (1000 / 30));
        paint(Math.max(0, now - start) / 1000);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  if (scene) {
    const fallback = () =>
      import("./crest").then(
        ({ paintCrest }) =>
          (c: CanvasRenderingContext2D, t: number, unit: number) =>
            paintCrest(c, award.icon ?? "🏆", t, unit),
      );
    const load =
      scene === "crest"
        ? fallback()
        : import("./illustrated")
            .then(({ prepareScene }) => prepareScene(scene))
            .catch(fallback);
    void load
      .then(async (draw) => {
        if (!(await ready())) return;
        const scale = Math.min(
          1.5,
          devicePixelRatio,
          1600 / Math.max(innerWidth, innerHeight),
        );
        canvas.width = Math.round(innerWidth * scale);
        canvas.height = Math.round(innerHeight * scale);
        const unit = Math.min(canvas.width / 500, canvas.height / 800);
        showScene(canvas);
        if (reduced.matches) draw(ctx, 2, unit);
        else render(3500, (t) => draw(ctx, t, unit));
      })
      .catch(stop);
  } else {
    void import("./mini")
      .then(async ({ paintMini }) => {
        if (!(await ready())) return;
        const size = Math.min(innerWidth, innerHeight, automatic ? 168 : 212);
        canvas.className = styles.mini;
        canvas.width = canvas.height = Math.round(
          size * Math.min(2, devicePixelRatio),
        );
        if (profile) {
          const duration = 2100;
          flyFromBadge(anchor, canvas, duration, signal);
          render(duration, (t) => paintMini(ctx, award, t * 1000 / duration, true));
          return;
        }
        const rect = anchor.getBoundingClientRect();
        const fit = (center: number, bound: number) =>
          Math.max(size / 2, Math.min(bound - size / 2, center));
        Object.assign(canvas.style, {
          width: size + "px",
          height: size + "px",
          left: fit(rect.left + rect.width / 2, innerWidth) + "px",
          top: fit(rect.top + rect.height / 2, innerHeight) + "px",
        });
        window.addEventListener("scroll", stop, { ...listen, capture: true });
        document.body.append(canvas);
        if (reduced.matches) {
          paintMini(ctx, award, 0.61);
          finishAfter(1350);
        } else render(1350, (t) => paintMini(ctx, award, t / 1.35));
      })
      .catch(stop);
  }
}

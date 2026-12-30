"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { claimWinterGift } from "@/lib/actions/winter";
import { setShowcaseAchievement } from "@/lib/actions/achievements";
import { drawBug } from "@/components/winter/sprite";
import styles from "./greeting.module.css";

export function Greeting({
  preview = false,
  owned = null,
}: {
  preview?: boolean;
  owned?: number | null;
}) {
  const [id, setId] = useState(owned);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  const root = useRef<HTMLElement>(null);
  const prize = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const won = id !== null;
  useEffect(() => {
    const media = gsap.matchMedia();
    const canvas = prize.current;
    const scope = root.current!;
    if (canvas) drawBug(canvas);
    if (won) title.current?.focus({ preventScroll: true });
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline();
      if (!canvas) {
        timeline
          .from(
            scope.querySelectorAll("h1 span"),
            {
              duration: 0.83,
              rotationX: -92,
              rotationZ: -9,
              x: -65,
              autoAlpha: 0,
              ease: "back.out(1.25)",
              stagger: 0.13,
            },
            0.08,
          )
          .from(
            scope.querySelector("p")!,
            { duration: 0.42, y: 16, opacity: 0 },
            0.52,
          )
          .from(
            scope.querySelector(`.${styles.primary}`)!,
            { duration: 0.48, y: 22, opacity: 0, ease: "back.out(1.9)" },
            0.7,
          );
        return;
      }
      const pose = { time: 0 };
      const part = (name: string) =>
        scope.querySelector('[data-part="' + name + '"]')!;
      timeline
        .from(
          part("box"),
          { y: 44, scale: 0.52, duration: 0.32, ease: "back.out(1.6)" },
          0.03,
        )
        .to(
          part("box"),
          {
            rotation: 6,
            scaleX: 1.04,
            scaleY: 0.94,
            duration: 0.06,
            repeat: 3,
            yoyo: true,
          },
          0.31,
        )
        .to(
          part("lid"),
          {
            y: -240,
            x: 145,
            rotation: 100,
            autoAlpha: 0,
            duration: 0.44,
            ease: "power2.out",
          },
          0.57,
        )
        .to(
          part("base"),
          { y: 76, autoAlpha: 0, duration: 0.32, ease: "power1.in" },
          0.61,
        )
        .from(
          canvas,
          {
            duration: 0.55,
            y: 50,
            rotation: -18,
            scale: 0.1,
            autoAlpha: 0,
            ease: "back.out(1.8)",
          },
          0.6,
        )
        .to(
          pose,
          {
            time: 1.75,
            duration: 1.75,
            ease: "none",
            onUpdate: () => drawBug(canvas, pose.time, "wave"),
            onComplete: () => drawBug(canvas),
          },
          0.61,
        )
        .from(
          part("sun"),
          { rotation: -75, duration: 1.82, ease: "power3.out" },
          0.47,
        )
        .from(
          part("won"),
          {
            duration: 0.43,
            y: 20,
            scale: 0.88,
            opacity: 0,
            ease: "back.out(1.5)",
          },
          0.83,
        )
        .from(part("actions"), { opacity: 0, y: 16, duration: 0.33 }, 1.06);
      const bits = scope.querySelectorAll("small");
      bits.forEach((bit, i) => {
        const angle = i * 2.4,
          radius = 100 + (i % 13) * 22;
        timeline
          .to(
            bit,
            {
              x: Math.cos(angle) * radius,
              y: Math.sin(angle) * radius - 55,
              opacity: 1,
              rotation: i * 20,
              duration: 0.45,
              ease: "power2.out",
            },
            0.61,
          )
          .to(
            bit,
            { y: "+=160", opacity: 0, duration: 0.92, ease: "power1.in" },
            1.06,
          );
      });
      return () => drawBug(canvas);
    });
    return () => media.revert();
  }, [won]);
  async function proceed() {
    if (pending) return;
    if (preview) {
      setId(won ? null : 0);
      return;
    }
    setPending(true);
    setError("");
    try {
      if (id === null) {
        const result = await claimWinterGift();
        if (result === null) setClosed(true);
        else setId(result);
      } else {
        const data = new FormData();
        data.set("achievementId", String(id));
        await setShowcaseAchievement(data);
        window.location.assign("/profile");
        return;
      }
    } catch {
      setError("Не удалось сохранить. Попробуй ещё раз.");
    }
    setPending(false);
  }
  return (
    <main className={styles.stage} ref={root} data-won={won}>
      {!won && (
        <div
          className={styles.art}
          role="img"
          aria-label="Баг Мороз выскакивает из коробки с подарком"
        />
      )}
      <header>
        <div className={styles.brand}>
          <svg viewBox="0 0 15 13" width="38" aria-hidden="true">
            <path
              fill="currentColor"
              d="M1 0h2v2H1zm11 0h2v2h-2zM3 2h2v2H3zm7 0h2v2h-2zM2 4h11v2h2v5h-2V8h-1v3H3V8H2v3H0V6h2zM3 11v2H1v-2zm9 0h2v2h-2z"
            />
            <path fill="#231243" d="M4 6h2v2H4zm5 0h2v2H9z" />
          </svg>
          КвантоЛинго
        </div>
        {preview ? (
          <Link href="/admin/achievements">К ачивкам</Link>
        ) : (
          <div className={styles.year}>
            <i />
            2027
            <i />
          </div>
        )}
      </header>
      {won ? (
        <section className={styles.reward}>
          <div className={styles.podium}>
            <div data-part="sun" />
            {Array.from({ length: 48 }, (_, i) => (
              <small aria-hidden key={i} />
            ))}
            <canvas ref={prize} width="96" height="96" aria-label="Баг Мороз" />
            <GiftBox />
          </div>
          <div data-part="won">
            <p className={styles.kicker}>
              <i />
              {preview ? "Предпросмотр" : "Награда получена"}
              <i />
            </p>
            <h1 ref={title} tabIndex={-1}>
              БАГ МОРОЗ
            </h1>
          </div>
          <div data-part="actions" className={styles.actions}>
            <button
              className={styles.primary}
              onClick={proceed}
              disabled={pending}
            >
              {preview
                ? "Показать ещё раз"
                : pending
                  ? "Сохраняем…"
                  : "Поставить в профиль"}
            </button>
            <a href={preview ? "/admin/achievements" : "/learn"}>
              {preview ? "К ачивкам" : "К урокам"}
            </a>
            {error && <p role="alert">{error}</p>}
          </div>
        </section>
      ) : (
        <section className={styles.welcome}>
          <div>
            <h1 aria-label="С Новым годом!">
              {["С НОВЫМ", "ГОДОМ!"].map((line) => (
                <span key={line} aria-hidden>
                  <b>{line}</b>
                  <em>{line}</em>
                </span>
              ))}
            </h1>
            <p>
              В системе обнаружен праздничный&nbsp;баг.
              <br />
              Удалять его мы не будем.
            </p>
            {closed ? (
              <a className={styles.primary} href="/learn">
                Праздник завершён. К урокам
              </a>
            ) : (
              <button
                className={styles.primary}
                onClick={proceed}
                disabled={pending}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M3 1h4v1h2V1h4v4h2v4h-1v6H2V9H1V5h2zm2 2v2h2V3zm4 0v2h2V3zM7 6H2v2h5zm2 0v2h5V6zM7 9v5h2V9z"
                  />
                </svg>
                {pending ? "Получаем…" : "Получить награду"}
              </button>
            )}
            {error && (
              <p role="alert">
                {error} <a href="/learn?skipGift=1">К урокам</a>
              </p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
function GiftBox() {
  return (
    <svg
      data-part="box"
      aria-hidden="true"
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
    >
      <g data-part="base" stroke="#1b0939" strokeWidth="2">
        <path fill="#9438ed" d="M12 30h40v25H12z" />
        <path stroke="none" fill="#6915b0" d="M12 30h40v8H12zm1 21h38v3H13z" />
        <path stroke="none" fill="#e1a1ff" d="M13 38h3v11h-3z" />
        <path fill="#ff1658" d="M27 30h10v25H27z" />
        <path stroke="none" fill="#ff8f94" d="M28 34h2v20h-2z" />
      </g>
      <g data-part="lid" stroke="#1b0939" strokeWidth="2">
        <path fill="#ff226c" d="M31 22L20 12h-6v10l14 5h8l14-5V12h-6L33 22z" />
        <path fill="#9c0c5a" d="M18 17l8 6h-8zm28 0l-8 6h8z" />
        <path fill="#c872ff" d="M9 24h46v10H9z" />
        <path stroke="none" fill="#fff" d="M10 25h44v2H10z" />
        <path fill="#ff1d62" d="M26 21h12v13H26z" />
        <path fill="#ff95b4" stroke="none" d="M27 22h3v10h-3z" />
      </g>
    </svg>
  );
}

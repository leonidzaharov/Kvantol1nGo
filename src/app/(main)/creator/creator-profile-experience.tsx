"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CREATOR_LEADERBOARD_ENTRY } from "@/lib/creator-profile";
import type { GlassScene } from "./glass-scene";
import styles from "./creator-profile.module.css";

const slides = [
  { label: "Наставник", lines: ["Леонид", "Наставник"], description: "Наставник Кванториума" },
  { label: "Опыт", lines: [CREATOR_LEADERBOARD_ENTRY.xpLabel, "XP"], description: `${CREATOR_LEADERBOARD_ENTRY.xpLabel} XP` },
  { label: "Выбор", lines: ["Учиться", "1000 возможностей", "Не учиться", "1000 причин"], description: "Учиться - 1000 возможностей. Не учиться - 1000 причин." },
] as const;

function subscribeMotion(callback: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", callback);
  return () => preference.removeEventListener("change", callback);
}
const motionSnapshot = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CreatorProfileExperience() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<GlassScene | null>(null);
  const selection = useRef({ slide: 0, paused: false });
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, () => false);

  useEffect(() => {
    let cancelled = false;
    let instance: GlassScene | undefined;
    void import("./glass-scene").then(({ createGlassScene }) => {
      if (cancelled || !canvas.current) return;
      instance = createGlassScene(canvas.current, slides[0].lines, () => {
        if (!cancelled) setReady(false);
      });
      scene.current = instance;
      instance.setPaused(selection.current.paused);
      instance.setHeadline(slides[selection.current.slide].lines, selection.current.slide);
      setReady(true);
    }).catch(() => {
      if (!cancelled) setReady(false);
    });
    return () => {
      cancelled = true;
      instance?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    selection.current.slide = slide;
    scene.current?.setHeadline(slides[slide].lines, slide);
  }, [slide]);

  useEffect(() => {
    selection.current.paused = paused;
    scene.current?.setPaused(paused);
  }, [paused]);

  function next(direction: number) {
    setSlide(current => (current + direction + slides.length) % slides.length);
  }

  return (
    <section className={styles.profile} data-creator-profile aria-label={CREATOR_LEADERBOARD_ENTRY.name}>
      <header className={styles.header}>
        <Link href="/leaderboard" className={styles.back}><ArrowLeft size={17} />В рейтинг</Link>
        <span className={styles.brand}>KvantoLingo</span>
      </header>
      <h1 className="sr-only">{CREATOR_LEADERBOARD_ENTRY.name}</h1>
      <div className={styles.stage}>
        <div className={`${styles.headline} ${slides[slide].lines.length > 2 ? styles.quoteHeadline : ""} ${ready ? styles.hiddenHeadline : ""}`} aria-hidden="true">
          {slides[slide].lines.map(line => <span key={line}>{line}</span>)}
        </div>
        <canvas ref={canvas} className={`${styles.canvas} ${ready ? styles.ready : ""}`} aria-hidden="true" />
      </div>
      <div className={styles.navigation} role="group" aria-label="Разделы профиля">
        {slides.map((item, index) => (
          <button key={item.label} type="button" className={styles.tab} aria-pressed={slide === index} onClick={() => setSlide(index)}>{item.label}</button>
        ))}
      </div>
      <footer className={styles.footer}>
        <p className={styles.caption} role="status" aria-live="polite">{slides[slide].description}</p>
        <div className={styles.controls}>
          <button type="button" aria-label="Предыдущий раздел" onClick={() => next(-1)}><ArrowLeft size={19} /></button>
          <span className={styles.counter} aria-hidden="true">{slide + 1} / {slides.length}</span>
          <button type="button" aria-label="Следующий раздел" onClick={() => next(1)}><ArrowRight size={19} /></button>
          {ready && !reducedMotion && <button type="button" className={styles.pause} aria-label={paused ? "Продолжить вращение" : "Приостановить вращение"} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>}
        </div>
      </footer>
    </section>
  );
}

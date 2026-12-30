"use client";
import { acknowledgeAchievementNotifications } from "@/lib/actions/achievements";
import { AwardIcon } from "./award-icon";
import { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import { playAward, stopAward } from "./play";
import type { Award } from "./motion";
import styles from "./motion.module.css";

type Props = Award & {
  auto?: boolean;
  profile?: boolean;
  pendingId?: number;
  compact?: boolean;
  showPlay?: boolean;
};

export function AwardButton({
  code,
  rarity,
  title,
  icon,
  auto = false,
  profile = false,
  pendingId,
  compact = false,
  showPlay = false,
}: Props) {
  const node = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    const button = node.current!;
    if (auto && (!pendingId || pendingId !== seen.current)) {
      timer.current = window.setTimeout(() => {
        playAward(button, { code, rarity, title, icon }, true, profile, pendingId
          ? async () => {
              const count = await acknowledgeAchievementNotifications([pendingId]);
              seen.current = pendingId;
              return count === 1;
            }
          : undefined);
      }, 430);
    }
    return () => {
      clearTimeout(timer.current);
      stopAward(button);
    };
  }, [auto, code, rarity, title, icon, profile, pendingId]);
  return (
    <button
      ref={node}
      className={styles.trigger}
      data-compact={compact}
      type="button"
      aria-label={"Анимация «" + title + "»"}
      title="Показать анимацию"
      onClick={() => {
        clearTimeout(timer.current);
        if (pendingId && seen.current !== pendingId) {
          seen.current = pendingId;
          void acknowledgeAchievementNotifications([pendingId]).catch(() => {
            seen.current = undefined;
          });
        }
        playAward(node.current!, { code, rarity, title, icon }, false, profile);
      }}
    >
      <AwardIcon code={code} icon={icon} compact={compact} />
      {showPlay && (
        <span className={styles.play}>
          <Play aria-hidden size={11} fill="currentColor" />
        </span>
      )}
    </button>
  );
}

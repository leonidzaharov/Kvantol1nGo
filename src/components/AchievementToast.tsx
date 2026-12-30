"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AwardIcon } from "./award-motion/award-icon";
import { AwardButton } from "./award-motion/award-button";
import { visibleAwards } from "./award-motion/motion";

import { ACHIEVEMENT_RARITY_LABELS } from "@/lib/achievement-rarity";
import type { UnlockedAchievement } from "@/lib/achievements";

import "./AchievementToast.css";

const AUTO_DISMISS_MS = 7000;

type Props = {
  achievements: UnlockedAchievement[];
  onDismiss: (id: number) => void;
};

export function AchievementToastStack({ achievements, onDismiss }: Props) {
  const visible = visibleAwards(achievements);
  if (visible.length === 0) return null;
  return <Announcement achievements={visible} onDismiss={onDismiss} />;
}

function Announcement({ achievements: visible, onDismiss }: Props) {
  // Keep the first choice while the notifications from this burst expire.
  const [featured] = useState(visible[0].id);
  const profile = usePathname().split("/")[1] === "profile";

  return (
    <div
      className="achievement-toast-stack"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {visible.map((achievement) => (
        <Toast
          key={achievement.id}
          profile={profile}
          auto={!profile && featured === achievement.id}
          achievement={achievement}
          onDismiss={onDismiss}
        />
      ))}
    </div>
  );
}

function Toast({
  achievement,
  auto,
  profile,
  onDismiss,
}: {
  achievement: UnlockedAchievement;
  auto: boolean;
  profile: boolean;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(
      () => onDismiss(achievement.id),
      AUTO_DISMISS_MS,
    );
    return () => window.clearTimeout(timer);
  }, [achievement.id, onDismiss]);

  return (
    <article
      className="achievement-toast achievement-rarity"
      data-rarity={achievement.rarity}
      data-state="unlocked"
      role="alert"
    >
      <div className="achievement-toast-icon achievement-rarity-label">
        {achievement.courseAward ? (
          <Link href="/achievements" aria-label="Открыть награду в достижениях">
            <AwardIcon code={achievement.code} icon={achievement.icon} />
          </Link>
        ) : (
          <AwardButton {...achievement} auto={auto} profile={profile} showPlay />
        )}
      </div>

      <div className="achievement-toast-body">
        <div className="achievement-toast-label achievement-rarity-accent">
          Новое достижение ·{" "}
          {ACHIEVEMENT_RARITY_LABELS[achievement.rarity]}
        </div>
        <div className="achievement-toast-title">{achievement.title}</div>
        <div className="achievement-toast-desc">{achievement.description}</div>
        {achievement.rewardCurrency > 0 && (
          <div className="achievement-toast-reward">
            +{achievement.rewardCurrency} монет
          </div>
        )}
      </div>

      <button
        type="button"
        className="achievement-toast-dismiss"
        aria-label="Скрыть уведомление"
        onClick={() => onDismiss(achievement.id)}
      >
        ×
      </button>
    </article>
  );
}

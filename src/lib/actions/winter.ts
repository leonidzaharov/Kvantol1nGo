"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/server-guard";
import { prisma } from "@/lib/db";
import { recordAdminAudit } from "@/lib/admin-audit";
import { WINTER_CODE } from "@/lib/winter";

export async function setWinterGreeting(enabled: boolean) {
  const actorId = await requireAdmin();
  if (typeof enabled !== "boolean") throw Error("BAD_REQUEST");
  await prisma.$transaction(async (tx) => {
    const gift = await tx.achievement.upsert({
      where: { code: WINTER_CODE },
      create: {
        code: WINTER_CODE,
        title: "Баг Мороз",
        description: "Новогодний подарок от наставника. Зима 2027",
        icon: "🎅",
        metric: "manual_award",
        targetValue: 1,
        rarity: "legendary",
        rewardCurrency: 0,
        isHidden: true,
        isActive: enabled,
      },
      update: { isActive: enabled },
    });
    await recordAdminAudit(tx, {
      actorId,
      action: enabled ? "published" : "unpublished",
      entityType: "achievement",
      entityId: gift.id,
      entityLabel: gift.title,
    });
  });
  revalidatePath("/admin/achievements");
  revalidatePath("/learn");
  revalidatePath("/holiday");
}

export async function claimWinterGift() {
  const userId = await requireUser();
  const id = await prisma.$transaction(async (tx) => {
    const gift = await tx.achievement.findFirst({
      where: {
        code: WINTER_CODE,
        isActive: true,
        metric: "manual_award",
        rewardCurrency: 0,
      },
      select: { id: true },
    });
    if (!gift) return null;
    const student = await tx.user.findFirst({
      where: { id: userId, isAdmin: false, profileConfiguredAt: { not: null } },
      select: { id: true },
    });
    if (!student) return null;
    const now = new Date();
    const owner = { userId, achievementId: gift.id };
    // The reveal is the notification. Duplicate clicks never change the first date.
    const award = {
      progress: 1,
      isUnlocked: true,
      unlockedAt: now,
      notifiedAt: now,
    };
    const created = await tx.userAchievement.createMany({
      data: [{ ...owner, ...award }],
      skipDuplicates: true,
    });
    if (!created.count) {
      await tx.userAchievement.updateMany({
        where: { ...owner, isUnlocked: false },
        data: award,
      });
    }
    return gift.id;
  });
  if (id !== null) {
    revalidatePath("/learn");
    revalidatePath("/achievements");
    revalidatePath("/profile");
    revalidatePath("/admin/achievements");
  }
  return id;
}

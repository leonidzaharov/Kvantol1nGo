import type { Prisma } from "@/generated/prisma";

export const WINTER_CODE = "new_year_2027";

// For this gift isActive controls claiming. Past recipients keep their trophy.
export function visibleAchievements(
  userId: string,
): Prisma.AchievementWhereInput {
  return {
    OR: [
      { isActive: true },
      { code: WINTER_CODE, users: { some: { userId, isUnlocked: true } } },
    ],
  };
}

export const ordinaryAchievement = {
  OR: [{ code: null }, { code: { not: WINTER_CODE } }],
} satisfies Prisma.AchievementWhereInput;

import { describe, it, vi, expect, afterAll, afterEach } from "vitest";
import {
  INTEGRATION_ADMIN_ID as mentor,
  INTEGRATION_STUDENT_ID as student,
} from "@/test/integration-global-setup";
import { prisma } from "@/lib/db";
import { visibleAchievements, WINTER_CODE } from "./winter";
import { claimWinterGift, setWinterGreeting } from "./actions/winter";
import {
  awardManualAchievement,
  deleteAchievement,
} from "./actions/achievements";

const session = vi.hoisted(() => ({ id: "" }));
vi.mock("@/auth", () => ({
  auth: async () => ({ user: session.id ? { id: session.id } : null }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const visible = (userId: string) =>
  prisma.achievement.findFirst({
    where: { code: WINTER_CODE, ...visibleAchievements(userId) },
  });
afterEach(async () => {
  await prisma.achievement.deleteMany({ where: { code: WINTER_CODE } });
});
afterAll(async () => {
  await prisma.$disconnect();
});
describe("Баг Мороз", () => {
  it("доступ к настройке только у наставника, до включения нет подарка", async () => {
    session.id = "";
    await expect(claimWinterGift()).rejects.toThrow("UNAUTHORIZED");
    session.id = student;
    await expect(setWinterGreeting(true)).rejects.toThrow("FORBIDDEN");
    expect(await claimWinterGift()).toBeNull();
    expect(await visible(student)).toBeNull();
  });
  it("переживает выключение, повторное включение и две вкладки", async () => {
    session.id = mentor;
    await setWinterGreeting(true);
    expect(await claimWinterGift()).toBeNull();
    const gift = await visible(student);
    expect(gift).toMatchObject({ rewardCurrency: 0, metric: "manual_award" });
    const id = gift!.id;
    const form = new FormData();
    form.set("achievementId", String(id));
    form.set("id", String(id));
    form.set("userId", student);
    await expect(awardManualAchievement(form)).rejects.toThrow("BAD_REQUEST");
    await expect(deleteAchievement(form)).rejects.toThrow();
    session.id = student;
    const balance = () =>
      prisma.user.findUniqueOrThrow({
        where: { id: student },
        select: { currency: true, totalXp: true },
      });
    const before = await balance();
    expect(await Promise.all([claimWinterGift(), claimWinterGift()])).toEqual([
      id,
      id,
    ]);
    expect(await balance()).toEqual(before);
    session.id = mentor;
    await setWinterGreeting(false);
    expect(await visible(student)).toMatchObject({ id, isActive: false });
    expect(await visible(mentor)).toBeNull();
    session.id = student;
    expect(await claimWinterGift()).toBeNull();
    session.id = mentor;
    await setWinterGreeting(true);
    expect(await visible(student)).toMatchObject({ id, isActive: true });
    const rows = await prisma.userAchievement.findMany({
      where: { userId: student, achievementId: id },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].notifiedAt).not.toBeNull();
  });
  it("открывает сохранённую закрытую награду и не меняет дату повторно", async () => {
    session.id = mentor;
    await setWinterGreeting(true);
    const gift = await prisma.achievement.findUniqueOrThrow({
      where: { code: WINTER_CODE },
    });
    const key = { userId: student, achievementId: gift.id };
    const where = { userId_achievementId: key };
    const locked = {
      progress: 0,
      isUnlocked: false,
      unlockedAt: null,
      notifiedAt: null,
    };
    await prisma.userAchievement.upsert({
      where,
      create: { ...key, ...locked },
      update: locked,
    });
    session.id = student;
    expect(await claimWinterGift()).toBe(gift.id);
    const first = await prisma.userAchievement.findUniqueOrThrow({ where });
    expect(first).toMatchObject({ isUnlocked: true, progress: 1 });
    expect(first.unlockedAt).toBeInstanceOf(Date);
    expect(await claimWinterGift()).toBe(gift.id);
    expect(await prisma.userAchievement.findUniqueOrThrow({ where })).toEqual(
      first,
    );
  });
});

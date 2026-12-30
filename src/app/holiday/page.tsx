import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server-guard";
import { prisma } from "@/lib/db";
import { WINTER_CODE } from "@/lib/winter";
import { Greeting } from "./greeting";

export default async function Holiday() {
  const userId = await requireUser();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true, profileConfiguredAt: true },
  });
  if (!user) redirect("/api/orphan-signout");
  if (user.isAdmin) return <Greeting preview />;
  if (!user.profileConfiguredAt) redirect("/profile-setup");
  const gift = await prisma.achievement.findUnique({
    where: { code: WINTER_CODE },
    select: {
      id: true,
      isActive: true,
      users: { where: { userId, isUnlocked: true }, select: { userId: true } },
    },
  });
  if (!gift?.isActive) redirect("/learn");
  return <Greeting owned={gift.users.length ? gift.id : null} />;
}

import Image from "next/image";
import { courseClip, type Award } from "./motion";

export function AwardIcon({
  code,
  icon,
  compact = false,
}: Pick<Award, "code" | "icon"> & { compact?: boolean }) {
  const clip = courseClip(code);
  if (!clip) return icon ?? "🏆";
  return (
    <Image
      src={clip.poster}
      alt=""
      unoptimized
      draggable={false}
      width={compact ? 33 : 44}
      height={compact ? Math.round(clip.height * 0.75) : clip.height}
    />
  );
}

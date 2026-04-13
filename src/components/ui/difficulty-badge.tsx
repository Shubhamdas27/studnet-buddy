import type { Difficulty } from "@prisma/client";

import { cn } from "@/lib/utils";

const STYLE_BY_DIFFICULTY: Record<Difficulty, string> = {
  EASY: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  MEDIUM: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  HARD: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

type DifficultyBadgeProps = {
  difficulty: Difficulty;
  className?: string;
};

export function DifficultyBadge({
  difficulty,
  className,
}: DifficultyBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide",
        STYLE_BY_DIFFICULTY[difficulty],
        className,
      )}
    >
      {difficulty}
    </span>
  );
}

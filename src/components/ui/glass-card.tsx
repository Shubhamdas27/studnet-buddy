import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type GlassCardProps = HTMLAttributes<HTMLDivElement>;

export function GlassCard({ className, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#222] bg-white/5 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)]",
        className,
      )}
      {...props}
    />
  );
}

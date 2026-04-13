"use client";

import { useState } from "react";

type ParticipationActionsProps = {
  contestSlug: string;
  isLoggedIn: boolean;
};

export function ParticipationActions({
  contestSlug,
  isLoggedIn,
}: ParticipationActionsProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<"LIVE" | "VIRTUAL" | null>(null);

  const participate = async (mode: "LIVE" | "VIRTUAL") => {
    if (!isLoggedIn) {
      setMessage("Please login to participate in contest.");
      return;
    }

    setIsLoading(mode);
    setMessage(null);

    try {
      const response = await fetch(`/api/contests/${contestSlug}/participate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mode }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to participate");
      }

      setMessage(
        `Joined ${mode === "LIVE" ? "Live" : "Virtual"} mode successfully!`,
      );
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Failed to participate",
      );
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => participate("LIVE")}
          disabled={isLoading !== null}
          className="rounded-full border border-[#814ac8]/40 bg-[#814ac8]/20 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isLoading === "LIVE" ? "Joining..." : "Join Live"}
        </button>
        <button
          type="button"
          onClick={() => participate("VIRTUAL")}
          disabled={isLoading !== null}
          className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isLoading === "VIRTUAL" ? "Joining..." : "Start Virtual"}
        </button>
      </div>

      {message ? <p className="text-xs text-zinc-300">{message}</p> : null}
    </div>
  );
}

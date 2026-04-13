import Link from "next/link";

import { GlassCard } from "@/components/ui/glass-card";
import { prisma } from "@/lib/prisma";

function getContestStatus(
  startAt: Date,
  endAt: Date,
  now: Date,
): "UPCOMING" | "LIVE" | "ENDED" {
  if (now < startAt) {
    return "UPCOMING";
  }

  if (now > endAt) {
    return "ENDED";
  }

  return "LIVE";
}

const STATUS_STYLE: Record<"UPCOMING" | "LIVE" | "ENDED", string> = {
  UPCOMING: "border-blue-500/40 bg-blue-500/10 text-blue-300",
  LIVE: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  ENDED: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
};

export default async function ContestsPage() {
  const now = new Date();

  const contests = await prisma.contest.findMany({
    orderBy: {
      startAt: "desc",
    },
    include: {
      problems: {
        select: {
          problemId: true,
        },
      },
      participations: {
        select: {
          id: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">Contests</h1>
        <p className="text-sm text-zinc-400">
          Join live coding contests or participate virtually on your own
          schedule.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {contests.map((contest) => {
          const status = getContestStatus(contest.startAt, contest.endAt, now);

          return (
            <GlassCard key={contest.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {contest.title}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {contest.description}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}
                >
                  {status}
                </span>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
                <p>🧩 Problems: {contest.problems.length}</p>
                <p>👥 Participants: {contest.participations.length}</p>
                <p>
                  🕒 Start:{" "}
                  {contest.startAt.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
                <p>
                  ⏳ End:{" "}
                  {contest.endAt.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>

              <Link
                href={`/contests/${contest.slug}`}
                className="mt-4 inline-flex rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white"
              >
                Open Contest
              </Link>
            </GlassCard>
          );
        })}
      </section>
    </div>
  );
}

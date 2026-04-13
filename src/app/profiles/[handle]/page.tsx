import { notFound, redirect } from "next/navigation";

import { SolveHeatmap } from "@/components/profile/solve-heatmap";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ProfilePageProps = {
  params: Promise<{
    handle: string;
  }>;
};

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { handle: rawHandle } = await params;
  const session = await getAuthSession();
  const handle = rawHandle.toLowerCase();

  let resolvedHandle = handle;
  if (handle === "me") {
    if (!session?.user?.id || !session.user.handle) {
      redirect("/login?callbackUrl=/profiles/me");
    }

    resolvedHandle = session.user.handle;
  }

  const user = await prisma.user.findUnique({
    where: {
      handle: resolvedHandle,
    },
    include: {
      college: {
        select: {
          name: true,
        },
      },
      userBadges: {
        include: {
          badge: true,
        },
        orderBy: {
          earnedAt: "desc",
        },
      },
      dailyStats: {
        orderBy: {
          date: "desc",
        },
        take: 365,
      },
    },
  });

  if (!user) {
    notFound();
  }

  const [solved, submissionStats] = await Promise.all([
    prisma.submission.findMany({
      where: {
        userId: user.id,
        verdict: "AC",
      },
      select: {
        problemId: true,
      },
      distinct: ["problemId"],
    }),
    prisma.submission.groupBy({
      by: ["verdict"],
      where: {
        userId: user.id,
      },
      _count: {
        verdict: true,
      },
    }),
  ]);

  const verdictMap = submissionStats.reduce<Record<string, number>>(
    (accumulator, entry) => ({
      ...accumulator,
      [entry.verdict]: entry._count.verdict,
    }),
    {},
  );

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="section-title">@{user.handle}</h1>
        <p className="text-sm text-zinc-400">
          {user.name ?? "Anonymous"} ·{" "}
          {user.college?.name ?? "No college selected"}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Solved", value: solved.length },
          { label: "Points", value: user.points },
          { label: "Current Streak", value: user.streak },
          { label: "Longest Streak", value: user.longestStreak },
        ].map((stat) => (
          <GlassCard key={stat.label} className="p-4">
            <p className="text-xs uppercase tracking-wide text-zinc-400">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {stat.value}
            </p>
          </GlassCard>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <GlassCard className="p-5">
          <h2 className="text-lg font-semibold text-white">
            Solve Heatmap (last 120 days)
          </h2>
          <p className="mb-3 mt-1 text-sm text-zinc-400">
            Consistency beats cramming. Keep that streak alive 🔥
          </p>
          <SolveHeatmap
            entries={user.dailyStats.map((entry) => ({
              date: entry.date,
              solvedCount: entry.solvedCount,
            }))}
          />
        </GlassCard>

        <GlassCard className="space-y-4 p-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Submission Stats
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {Object.entries(verdictMap).map(([verdict, count]) => (
                <li
                  key={verdict}
                  className="flex items-center justify-between rounded-lg bg-black/60 px-3 py-2"
                >
                  <span className="text-zinc-300">{verdict}</span>
                  <span className="font-medium text-zinc-100">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Badges</h2>
            {user.userBadges.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">
                No badges yet. Solve more problems to unlock!
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {user.userBadges.map((entry) => (
                  <span
                    key={entry.badge.key}
                    className="rounded-full border border-[#814ac8]/40 bg-[#814ac8]/15 px-3 py-1 text-xs text-[#df7afe]"
                  >
                    {entry.badge.icon} {entry.badge.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </GlassCard>
      </section>
    </div>
  );
}

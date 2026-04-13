import Link from "next/link";
import { notFound } from "next/navigation";

import { ParticipationActions } from "@/components/contest/participation-actions";
import { DifficultyBadge } from "@/components/ui/difficulty-badge";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ContestDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ContestDetailPage({
  params,
}: ContestDetailPageProps) {
  const { slug } = await params;
  const session = await getAuthSession();

  const contest = await prisma.contest.findUnique({
    where: {
      slug,
    },
    include: {
      problems: {
        orderBy: {
          orderIndex: "asc",
        },
        include: {
          problem: {
            select: {
              slug: true,
              title: true,
              difficulty: true,
            },
          },
        },
      },
      participations: {
        include: {
          user: {
            select: {
              handle: true,
              name: true,
              college: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: [{ score: "desc" }, { penalty: "asc" }, { updatedAt: "asc" }],
        take: 20,
      },
    },
  });

  if (!contest) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="section-title">{contest.title}</h1>
        <p className="text-sm text-zinc-400">{contest.description}</p>
        <div className="grid gap-2 text-sm text-zinc-300 sm:grid-cols-2 lg:grid-cols-4">
          <p>
            Start:{" "}
            {contest.startAt.toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <p>
            End:{" "}
            {contest.endAt.toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <p>Duration: {contest.durationMinutes} min</p>
          <p>Participants: {contest.participations.length}</p>
        </div>
        <ParticipationActions
          contestSlug={contest.slug}
          isLoggedIn={Boolean(session?.user?.id)}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <GlassCard className="p-5">
          <h2 className="text-lg font-semibold text-white">Contest Problems</h2>
          <div className="mt-4 space-y-3">
            {contest.problems.map((entry, index) => (
              <div
                key={entry.problemId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222] bg-black/60 p-3"
              >
                <div>
                  <p className="text-xs text-zinc-500">Problem {index + 1}</p>
                  <Link
                    href={`/problems/${entry.problem.slug}?contest=${contest.id}`}
                    className="font-medium text-zinc-100 hover:text-[#df7afe]"
                  >
                    {entry.problem.title}
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <DifficultyBadge difficulty={entry.problem.difficulty} />
                  <span className="rounded-full border border-[#333] px-2 py-1 text-xs text-zinc-300">
                    {entry.points} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="text-lg font-semibold text-white">Leaderboard</h2>
          <div className="mt-4 space-y-2">
            {contest.participations.map((entry, index) => (
              <div
                key={entry.id}
                className="rounded-xl border border-[#222] bg-black/60 p-3 text-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-zinc-100">
                    #{index + 1} @{entry.user.handle}
                  </p>
                  <p className="font-semibold text-[#df7afe]">
                    {entry.score} pts
                  </p>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {entry.user.name ?? "Anonymous"} ·{" "}
                  {entry.user.college?.name ?? "No college"} · Penalty{" "}
                  {entry.penalty}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>
    </div>
  );
}

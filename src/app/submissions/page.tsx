import Link from "next/link";
import { redirect } from "next/navigation";

import { DifficultyBadge } from "@/components/ui/difficulty-badge";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VERDICT_COLORS: Record<string, string> = {
  AC: "text-emerald-300",
  WA: "text-rose-300",
  TLE: "text-amber-300",
  MLE: "text-orange-300",
  CE: "text-pink-300",
  RE: "text-red-300",
  PENDING: "text-blue-300",
};

export default async function SubmissionsPage() {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/submissions");
  }

  const submissions = await prisma.submission.findMany({
    where: {
      userId: session.user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 200,
    include: {
      problem: {
        select: {
          slug: true,
          title: true,
          difficulty: true,
        },
      },
      contest: {
        select: {
          slug: true,
          title: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">Submission History</h1>
        <p className="text-sm text-zinc-400">
          Track all your attempts, verdicts, and performance stats.
        </p>
      </section>

      <GlassCard className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-[#222] text-left text-zinc-400">
              <th className="px-4 py-3">Problem</th>
              <th className="px-4 py-3">Difficulty</th>
              <th className="px-4 py-3">Verdict</th>
              <th className="px-4 py-3">Language</th>
              <th className="px-4 py-3">Runtime</th>
              <th className="px-4 py-3">Memory</th>
              <th className="px-4 py-3">Contest</th>
              <th className="px-4 py-3">Submitted At</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((submission) => (
              <tr
                key={submission.id}
                className="border-b border-[#151515] text-zinc-200 hover:bg-white/5"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/problems/${submission.problem.slug}`}
                    className="font-medium hover:text-[#df7afe]"
                  >
                    {submission.problem.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <DifficultyBadge difficulty={submission.problem.difficulty} />
                </td>
                <td
                  className={`px-4 py-3 font-semibold ${VERDICT_COLORS[submission.verdict] ?? "text-zinc-300"}`}
                >
                  {submission.verdict}
                </td>
                <td className="px-4 py-3 uppercase text-zinc-300">
                  {submission.language}
                </td>
                <td className="px-4 py-3 text-zinc-300">
                  {submission.runtimeMs ?? "—"} ms
                </td>
                <td className="px-4 py-3 text-zinc-300">
                  {submission.memoryKb ?? "—"} KB
                </td>
                <td className="px-4 py-3 text-zinc-300">
                  {submission.contest?.title ?? "Practice"}
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {submission.createdAt.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}

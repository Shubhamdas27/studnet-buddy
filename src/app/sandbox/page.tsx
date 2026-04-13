import Link from "next/link";
import { notFound } from "next/navigation";

import { CodeWorkspace } from "@/components/problem/code-workspace";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { parseStarterCode } from "@/lib/problem-json";
import { prisma } from "@/lib/prisma";

export default async function SandboxPage() {
  const [problem, session] = await Promise.all([
    prisma.problem.findFirst({
      where: {
        isPlacementCurated: true,
      },
      orderBy: [{ difficulty: "asc" }, { title: "asc" }],
      select: {
        slug: true,
        title: true,
        starterCode: true,
      },
    }),
    getAuthSession(),
  ]);

  if (!problem) {
    notFound();
  }

  const starterCode = parseStarterCode(problem.starterCode);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="section-title">Sandbox</h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Instant coding workspace like LeetCode. Run your code quickly across
            languages without opening a full problem page.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/problems/${problem.slug}`}
            className="rounded-full border border-[#333] px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-white/10"
          >
            Open Full Problem
          </Link>
          <Link
            href="/problems"
            className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#814ac8]/30"
          >
            Browse Problems
          </Link>
        </div>
      </section>

      <GlassCard className="p-4">
        <p className="mb-2 text-xs text-zinc-500">
          Starter template loaded from: {problem.title}
        </p>
        <CodeWorkspace
          problemSlug={problem.slug}
          starterCode={starterCode}
          isAuthenticated={Boolean(session?.user?.id)}
          contestId={null}
          allowSubmit={false}
        />
      </GlassCard>
    </div>
  );
}

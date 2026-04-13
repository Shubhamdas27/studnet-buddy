import Link from "next/link";
import { Difficulty, Prisma } from "@prisma/client";

import { DifficultyBadge } from "@/components/ui/difficulty-badge";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ProblemsPageProps = {
  searchParams?: Promise<{
    query?: string | string[];
    difficulty?: string | string[];
    company?: string | string[];
    topic?: string | string[];
    tags?: string | string[];
  }>;
};

const DIFFICULTIES: Difficulty[] = ["EASY", "MEDIUM", "HARD"];

export default async function ProblemsPage({
  searchParams,
}: ProblemsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const firstValue = (value: string | string[] | undefined): string =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const query = firstValue(resolvedSearchParams?.query).trim();
  const difficulty = firstValue(resolvedSearchParams?.difficulty);
  const company = firstValue(resolvedSearchParams?.company).trim();
  const topic = firstValue(resolvedSearchParams?.topic).trim();
  const tags = firstValue(resolvedSearchParams?.tags)
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const where: Prisma.ProblemWhereInput = {
    isPlacementCurated: true,
  };

  if (difficulty && DIFFICULTIES.includes(difficulty as Difficulty)) {
    where.difficulty = difficulty as Difficulty;
  }

  if (query) {
    where.OR = [
      {
        title: {
          contains: query,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: query,
          mode: "insensitive",
        },
      },
    ];
  }

  if (company) {
    where.companies = {
      has: company,
    };
  }

  if (topic) {
    where.topics = {
      has: topic,
    };
  }

  if (tags.length > 0) {
    where.tags = {
      some: {
        tag: {
          name: {
            in: tags,
          },
        },
      },
    };
  }

  const [problems, filterTags, session] = await Promise.all([
    prisma.problem.findMany({
      where,
      orderBy: [{ difficulty: "asc" }, { title: "asc" }],
      take: 250,
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        companies: true,
        topics: true,
        acceptedCount: true,
        submissionCount: true,
        tags: {
          select: {
            tag: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    }),
    prisma.tag.findMany({
      orderBy: {
        name: "asc",
      },
      take: 40,
      select: {
        name: true,
      },
    }),
    getAuthSession(),
  ]);

  const solvedProblemIds = new Set<string>();
  if (session?.user?.id) {
    const solved = await prisma.submission.findMany({
      where: {
        userId: session.user.id,
        verdict: "AC",
        problemId: {
          in: problems.map((problem) => problem.id),
        },
      },
      select: {
        problemId: true,
      },
      distinct: ["problemId"],
    });

    for (const item of solved) {
      solvedProblemIds.add(item.problemId);
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="section-title">Problems</h1>
        <p className="text-sm text-zinc-400">
          250 curated placement questions with LeetCode-style filters and
          multi-language practice.
        </p>
      </section>

      <GlassCard className="p-4">
        <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <input
            type="text"
            name="query"
            defaultValue={query}
            placeholder="Search title or statement"
            className="rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
          />

          <select
            name="difficulty"
            aria-label="Filter problems by difficulty"
            defaultValue={difficulty ?? ""}
            className="rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
          >
            <option value="">All Difficulty</option>
            {DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <input
            type="text"
            name="company"
            defaultValue={company}
            placeholder="Company e.g. Amazon"
            className="rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
          />

          <input
            type="text"
            name="topic"
            defaultValue={topic}
            placeholder="Topic e.g. Graph"
            className="rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
          />

          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white"
          >
            Apply Filters
          </button>

          <div className="md:col-span-2 xl:col-span-5">
            <label className="mb-1 block text-xs text-zinc-400">
              Tags (comma separated)
            </label>
            <input
              type="text"
              name="tags"
              defaultValue={firstValue(resolvedSearchParams?.tags)}
              placeholder="Array, Dynamic Programming"
              className="w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
            />
            <p className="mt-2 text-xs text-zinc-500">
              Popular tags:{" "}
              {filterTags
                .slice(0, 12)
                .map((tag) => tag.name)
                .join(", ")}
            </p>
          </div>
        </form>
      </GlassCard>

      <GlassCard className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-[#222] text-left text-zinc-400">
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Difficulty</th>
              <th className="px-4 py-3">Topics</th>
              <th className="px-4 py-3">Companies</th>
              <th className="px-4 py-3">Acceptance</th>
            </tr>
          </thead>
          <tbody>
            {problems.map((problem) => {
              const acceptance =
                problem.submissionCount === 0
                  ? 0
                  : Math.round(
                      (problem.acceptedCount / problem.submissionCount) * 100,
                    );

              return (
                <tr
                  key={problem.id}
                  className="border-b border-[#151515] text-zinc-200 transition hover:bg-white/5"
                >
                  <td className="px-4 py-3">
                    {solvedProblemIds.has(problem.id) ? (
                      <span className="rounded-full border border-emerald-500/50 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-300">
                        Solved
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/problems/${problem.slug}`}
                      className="font-medium text-zinc-100 hover:text-[#df7afe]"
                    >
                      {problem.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {problem.topics.join(", ")}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {problem.companies.join(", ")}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{acceptance}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}

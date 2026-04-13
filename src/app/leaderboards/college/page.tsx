import { GlassCard } from "@/components/ui/glass-card";
import { rankLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";

type CollegeLeaderboardPageProps = {
  searchParams?: Promise<{
    college?: string | string[];
  }>;
};

export default async function CollegeLeaderboardPage({
  searchParams,
}: CollegeLeaderboardPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const firstValue = (value: string | string[] | undefined): string =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  const colleges = await prisma.college.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      name: true,
    },
  });

  const selectedCollege =
    firstValue(resolvedSearchParams?.college).trim() || colleges[0]?.name || "";

  const users = selectedCollege
    ? await prisma.user.findMany({
        where: {
          college: {
            name: {
              equals: selectedCollege,
              mode: "insensitive",
            },
          },
        },
        orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
        take: 100,
        select: {
          id: true,
          handle: true,
          name: true,
          points: true,
          streak: true,
          college: {
            select: {
              name: true,
            },
          },
        },
      })
    : [];

  const solved = users.length
    ? await prisma.submission.findMany({
        where: {
          userId: {
            in: users.map((user) => user.id),
          },
          verdict: "AC",
        },
        select: {
          userId: true,
          problemId: true,
        },
        distinct: ["userId", "problemId"],
      })
    : [];

  const solvedByUser = solved.reduce<Record<string, number>>(
    (accumulator, entry) => ({
      ...accumulator,
      [entry.userId]: (accumulator[entry.userId] ?? 0) + 1,
    }),
    {},
  );

  const ranked = rankLeaderboard(
    users.map((user) => ({
      userId: user.id,
      handle: user.handle,
      name: user.name,
      collegeName: user.college?.name ?? null,
      points: user.points,
      solvedCount: solvedByUser[user.id] ?? 0,
      streak: user.streak,
    })),
  );

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">College Leaderboard</h1>
        <p className="text-sm text-zinc-400">
          Compare your progress with peers from the same college.
        </p>
      </section>

      <GlassCard className="p-4">
        <form className="flex flex-wrap items-end gap-3">
          <label className="block text-sm text-zinc-300">
            College
            <select
              name="college"
              defaultValue={selectedCollege}
              className="mt-1 min-w-64 rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
            >
              {colleges.map((college) => (
                <option key={college.name} value={college.name}>
                  {college.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white"
          >
            Show Ranking
          </button>
        </form>
      </GlassCard>

      <GlassCard className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-[#222] text-left text-zinc-400">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Handle</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Solved</th>
              <th className="px-4 py-3">Streak</th>
            </tr>
          </thead>
          <tbody>
            {ranked.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-zinc-500" colSpan={6}>
                  No users found for the selected college.
                </td>
              </tr>
            ) : (
              ranked.map((entry) => (
                <tr
                  key={entry.userId}
                  className="border-b border-[#151515] text-zinc-200 hover:bg-white/5"
                >
                  <td className="px-4 py-3 font-semibold text-[#df7afe]">
                    #{entry.rank}
                  </td>
                  <td className="px-4 py-3">@{entry.handle}</td>
                  <td className="px-4 py-3">{entry.name ?? "Anonymous"}</td>
                  <td className="px-4 py-3">{entry.points}</td>
                  <td className="px-4 py-3">{entry.solvedCount}</td>
                  <td className="px-4 py-3">🔥 {entry.streak}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}

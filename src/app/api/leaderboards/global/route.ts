import { apiError, apiSuccess } from "@/lib/api";
import { rankLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit") ?? "50"), 1),
      200,
    );

    const users = await prisma.user.findMany({
      orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
      take: limit,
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
    });

    const userIds = users.map((user) => user.id);

    const solvedSubmissions = await prisma.submission.findMany({
      where: {
        userId: {
          in: userIds,
        },
        verdict: "AC",
      },
      select: {
        userId: true,
        problemId: true,
      },
      distinct: ["userId", "problemId"],
    });

    const solvedByUser = solvedSubmissions.reduce<Record<string, number>>(
      (accumulator, item) => {
        const nextCount = (accumulator[item.userId] ?? 0) + 1;
        return {
          ...accumulator,
          [item.userId]: nextCount,
        };
      },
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

    return apiSuccess(ranked);
  } catch {
    return apiError("Failed to load global leaderboard", 500);
  }
}

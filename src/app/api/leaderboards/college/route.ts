import { apiError, apiSuccess } from "@/lib/api";
import { rankLeaderboard } from "@/lib/leaderboard";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const collegeName = searchParams.get("college")?.trim();
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit") ?? "100"), 1),
      200,
    );

    if (!collegeName) {
      return apiError("college query parameter is required", 400);
    }

    const users = await prisma.user.findMany({
      where: {
        college: {
          name: {
            equals: collegeName,
            mode: "insensitive",
          },
        },
      },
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

    if (users.length === 0) {
      return apiSuccess([]);
    }

    const solvedSubmissions = await prisma.submission.findMany({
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
    });

    const solvedByUser = solvedSubmissions.reduce<Record<string, number>>(
      (accumulator, item) => {
        const count = (accumulator[item.userId] ?? 0) + 1;
        return {
          ...accumulator,
          [item.userId]: count,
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
    return apiError("Failed to load college leaderboard", 500);
  }
}

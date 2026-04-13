import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    handle: string;
  }>;
};

export async function GET(_: Request, context: RouteContext) {
  try {
    const { handle } = await context.params;

    const user = await prisma.user.findUnique({
      where: {
        handle: handle.toLowerCase(),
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
      return apiError("Profile not found", 404);
    }

    const [solved, submissionsByVerdict] = await Promise.all([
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

    const submissionStats = submissionsByVerdict.reduce<Record<string, number>>(
      (accumulator, entry) => ({
        ...accumulator,
        [entry.verdict]: entry._count.verdict,
      }),
      {},
    );

    return apiSuccess({
      id: user.id,
      handle: user.handle,
      name: user.name,
      college: user.college?.name ?? null,
      points: user.points,
      streak: user.streak,
      longestStreak: user.longestStreak,
      solvedCount: solved.length,
      submissionStats,
      badges: user.userBadges.map((entry) => ({
        key: entry.badge.key,
        name: entry.badge.name,
        description: entry.badge.description,
        icon: entry.badge.icon,
        earnedAt: entry.earnedAt,
      })),
      heatmap: user.dailyStats.map((entry) => ({
        date: entry.date,
        solvedCount: entry.solvedCount,
        pointsEarned: entry.pointsEarned,
      })),
    });
  } catch {
    return apiError("Failed to load profile", 500);
  }
}

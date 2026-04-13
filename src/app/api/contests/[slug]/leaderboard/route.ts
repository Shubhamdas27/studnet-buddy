import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

export async function GET(_: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;

    const contest = await prisma.contest.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
      },
    });

    if (!contest) {
      return apiError("Contest not found", 404);
    }

    const participations = await prisma.contestParticipation.findMany({
      where: {
        contestId: contest.id,
      },
      include: {
        user: {
          select: {
            id: true,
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
      take: 200,
    });

    const data = participations.map((entry, index) => ({
      rank: index + 1,
      score: entry.score,
      penalty: entry.penalty,
      mode: entry.mode,
      handle: entry.user.handle,
      name: entry.user.name,
      college: entry.user.college?.name ?? null,
      startedAt: entry.startedAt,
      endedAt: entry.endedAt,
    }));

    return apiSuccess(data);
  } catch {
    return apiError("Failed to load contest leaderboard", 500);
  }
}

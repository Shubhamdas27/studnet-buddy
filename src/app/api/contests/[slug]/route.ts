import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

export async function GET(_: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;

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
      },
    });

    if (!contest) {
      return apiError("Contest not found", 404);
    }

    let participation = null;
    if (session?.user?.id) {
      participation = await prisma.contestParticipation.findFirst({
        where: {
          userId: session.user.id,
          contestId: contest.id,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    }

    const totalParticipants = await prisma.contestParticipation.count({
      where: {
        contestId: contest.id,
      },
    });

    return apiSuccess({
      id: contest.id,
      slug: contest.slug,
      title: contest.title,
      description: contest.description,
      startAt: contest.startAt,
      endAt: contest.endAt,
      durationMinutes: contest.durationMinutes,
      totalParticipants,
      currentUserParticipation: participation,
      problems: contest.problems.map((entry) => ({
        problemId: entry.problemId,
        slug: entry.problem.slug,
        title: entry.problem.title,
        difficulty: entry.problem.difficulty,
        points: entry.points,
        orderIndex: entry.orderIndex,
      })),
    });
  } catch {
    return apiError("Failed to load contest", 500);
  }
}

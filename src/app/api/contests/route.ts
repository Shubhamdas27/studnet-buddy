import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

function getContestStatus(
  startAt: Date,
  endAt: Date,
  now: Date,
): "UPCOMING" | "LIVE" | "ENDED" {
  if (now < startAt) {
    return "UPCOMING";
  }

  if (now > endAt) {
    return "ENDED";
  }

  return "LIVE";
}

export async function GET() {
  try {
    const now = new Date();

    const contests = await prisma.contest.findMany({
      orderBy: {
        startAt: "desc",
      },
      include: {
        problems: {
          select: {
            problemId: true,
          },
        },
      },
    });

    return apiSuccess(
      contests.map((contest) => ({
        id: contest.id,
        slug: contest.slug,
        title: contest.title,
        description: contest.description,
        startAt: contest.startAt,
        endAt: contest.endAt,
        durationMinutes: contest.durationMinutes,
        status: getContestStatus(contest.startAt, contest.endAt, now),
        problemCount: contest.problems.length,
      })),
    );
  } catch {
    return apiError("Failed to load contests", 500);
  }
}

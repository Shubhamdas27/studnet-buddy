import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { BADGE_RULES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { takeRateLimit } from "@/lib/rate-limit";
import { contestParticipationSchema } from "@/lib/validators";

type RouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;

    const session = await getAuthSession();
    if (!session?.user?.id) {
      return apiError("Unauthorized", 401);
    }

    const joinRateLimit = takeRateLimit({
      key: `contest-join:${session.user.id}`,
      limit: 15,
      windowMs: 60_000,
    });

    if (!joinRateLimit.success) {
      return apiError("Rate limit exceeded. Please try again shortly.", 429);
    }

    const contest = await prisma.contest.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
      },
    });

    if (!contest) {
      return apiError("Contest not found", 404);
    }

    const payload = (await request.json()) as unknown;
    const parsed = contestParticipationSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message ?? "Invalid payload",
        400,
      );
    }

    const now = new Date();
    if (
      parsed.data.mode === "LIVE" &&
      (now < contest.startAt || now > contest.endAt)
    ) {
      return apiError("Live contest window is closed", 403);
    }

    const participation = await prisma.contestParticipation.upsert({
      where: {
        userId_contestId_mode: {
          userId: session.user.id,
          contestId: contest.id,
          mode: parsed.data.mode,
        },
      },
      update: {},
      create: {
        userId: session.user.id,
        contestId: contest.id,
        mode: parsed.data.mode,
      },
    });

    const rookieBadge = await prisma.badge.findUnique({
      where: {
        key: BADGE_RULES.CONTEST_ROOKIE,
      },
      select: {
        id: true,
      },
    });

    if (rookieBadge) {
      await prisma.userBadge.upsert({
        where: {
          userId_badgeId: {
            userId: session.user.id,
            badgeId: rookieBadge.id,
          },
        },
        update: {},
        create: {
          userId: session.user.id,
          badgeId: rookieBadge.id,
        },
      });
    }

    return apiSuccess(participation);
  } catch {
    return apiError("Failed to participate in contest", 500);
  }
}

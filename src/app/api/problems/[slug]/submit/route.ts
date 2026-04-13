import type { Prisma } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { BADGE_RULES } from "@/lib/constants";
import { evaluateTestCases } from "@/lib/judge0";
import { parseTestCases } from "@/lib/problem-json";
import { prisma } from "@/lib/prisma";
import { takeRateLimit } from "@/lib/rate-limit";
import { calculateStreak, getPointsForDifficulty } from "@/lib/scoring";
import { submitCodeSchema } from "@/lib/validators";

type RouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;

    const session = await getAuthSession();
    if (!session?.user?.id) {
      return apiError("Unauthorized", 401);
    }

    const userId = session.user.id;
    const submitRateLimit = takeRateLimit({
      key: `submit:${userId}`,
      limit: 20,
      windowMs: 60_000,
    });

    if (!submitRateLimit.success) {
      return apiError("Rate limit exceeded. Please try again shortly.", 429);
    }

    const body = (await request.json()) as unknown;
    const parsed = submitCodeSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message ?? "Invalid payload",
        400,
      );
    }

    const problem = await prisma.problem.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
        difficulty: true,
        hiddenTests: true,
        timeLimitMs: true,
        memoryLimitKb: true,
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    const hiddenTests = parseTestCases(problem.hiddenTests);
    if (hiddenTests.length === 0) {
      return apiError("No hidden tests configured", 400);
    }

    const now = new Date();
    const contestId = parsed.data.contestId ?? null;

    let contestContext: {
      contestId: string;
      participationId: string;
      points: number;
    } | null = null;

    if (contestId) {
      const contestProblem = await prisma.contestProblem.findUnique({
        where: {
          contestId_problemId: {
            contestId,
            problemId: problem.id,
          },
        },
        select: {
          points: true,
          contest: {
            select: {
              startAt: true,
              endAt: true,
              durationMinutes: true,
            },
          },
        },
      });

      if (!contestProblem) {
        return apiError("Problem is not part of the specified contest", 400);
      }

      const participation = await prisma.contestParticipation.findFirst({
        where: {
          userId,
          contestId,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          mode: true,
          startedAt: true,
          endedAt: true,
        },
      });

      if (!participation) {
        return apiError("Join the contest before submitting.", 403);
      }

      if (participation.mode === "LIVE") {
        if (
          now < contestProblem.contest.startAt ||
          now > contestProblem.contest.endAt
        ) {
          return apiError("Live contest window is closed.", 403);
        }
      }

      if (participation.mode === "VIRTUAL") {
        const virtualEndAt = new Date(
          participation.startedAt.getTime() +
            contestProblem.contest.durationMinutes * 60 * 1000,
        );

        if (participation.endedAt || now > virtualEndAt) {
          return apiError("Virtual contest session has ended.", 403);
        }
      }

      contestContext = {
        contestId,
        participationId: participation.id,
        points: contestProblem.points,
      };
    }

    const evaluation = await evaluateTestCases({
      language: parsed.data.language,
      sourceCode: parsed.data.sourceCode,
      testCases: hiddenTests,
      timeLimitSec: Math.max(problem.timeLimitMs / 1000, 1),
      memoryLimitKb: problem.memoryLimitKb,
    });

    const result = await prisma.$transaction(async (transaction) => {
      const submission = await transaction.submission.create({
        data: {
          userId,
          problemId: problem.id,
          contestId,
          language: parsed.data.language,
          sourceCode: parsed.data.sourceCode,
          verdict: evaluation.verdict,
          runtimeMs: evaluation.runtimeMs,
          memoryKb: evaluation.memoryKb,
          passedTests: evaluation.passedTests,
          totalTests: evaluation.totalTests,
          stdout: evaluation.stdout,
          stderr: evaluation.stderr,
          compileOutput: evaluation.compileOutput,
          judgeToken: evaluation.judgeToken,
          kind: contestId ? "CONTEST" : "PRACTICE",
        },
      });

      const problemUpdateData: Prisma.ProblemUpdateInput = {
        submissionCount: {
          increment: 1,
        },
      };

      if (evaluation.verdict === "AC") {
        problemUpdateData.acceptedCount = {
          increment: 1,
        };
      }

      await transaction.problem.update({
        where: {
          id: problem.id,
        },
        data: problemUpdateData,
      });

      let awardedPoints = 0;
      let updatedStreak = 0;
      let awardedBadges: string[] = [];

      if (evaluation.verdict === "AC") {
        const solvedInsert = await transaction.userSolvedProblem.createMany({
          data: [
            {
              userId,
              problemId: problem.id,
            },
          ],
          skipDuplicates: true,
        });

        const isFirstAcceptedForUser = solvedInsert.count > 0;

        if (isFirstAcceptedForUser) {
          const user = await transaction.user.findUnique({
            where: {
              id: userId,
            },
            select: {
              points: true,
              streak: true,
              longestStreak: true,
              lastSolvedDate: true,
            },
          });

          if (user) {
            awardedPoints = getPointsForDifficulty(problem.difficulty);

            const streak = calculateStreak({
              currentStreak: user.streak,
              longestStreak: user.longestStreak,
              lastSolvedDate: user.lastSolvedDate,
              now,
            });

            updatedStreak = streak.streak;

            await transaction.user.update({
              where: {
                id: userId,
              },
              data: {
                points: {
                  increment: awardedPoints,
                },
                streak: streak.streak,
                longestStreak: streak.longestStreak,
                lastSolvedDate: now,
              },
            });

            const solveDate = startOfUtcDay(now);
            await transaction.userDailyStat.upsert({
              where: {
                userId_date: {
                  userId,
                  date: solveDate,
                },
              },
              update: {
                solvedCount: {
                  increment: 1,
                },
                pointsEarned: {
                  increment: awardedPoints,
                },
              },
              create: {
                userId,
                date: solveDate,
                solvedCount: 1,
                pointsEarned: awardedPoints,
              },
            });

            const solvedDistinctProblems =
              await transaction.userSolvedProblem.count({
                where: {
                  userId,
                },
              });

            const badgeKeys: string[] = [];

            if (streak.streak >= 10) {
              badgeKeys.push(BADGE_RULES.STREAK_10);
            }

            if (solvedDistinctProblems >= 50) {
              badgeKeys.push(BADGE_RULES.SOLVED_50);
            }

            if (solvedDistinctProblems >= 100) {
              badgeKeys.push(BADGE_RULES.SOLVED_100);
            }

            if (badgeKeys.length > 0) {
              const badges = await transaction.badge.findMany({
                where: {
                  key: {
                    in: badgeKeys,
                  },
                },
              });

              for (const badge of badges) {
                await transaction.userBadge.upsert({
                  where: {
                    userId_badgeId: {
                      userId,
                      badgeId: badge.id,
                    },
                  },
                  update: {},
                  create: {
                    userId,
                    badgeId: badge.id,
                  },
                });
              }

              awardedBadges = badges.map((badge) => badge.name);
            }
          }
        }
      }

      if (contestContext && evaluation.verdict === "AC") {
        const contestSolveInsert =
          await transaction.contestSolvedProblem.createMany({
            data: [
              {
                participationId: contestContext.participationId,
                problemId: problem.id,
              },
            ],
            skipDuplicates: true,
          });

        if (contestSolveInsert.count > 0) {
          await transaction.contestParticipation.update({
            where: {
              id: contestContext.participationId,
            },
            data: {
              score: {
                increment: contestContext.points,
              },
            },
          });
        }
      }

      return {
        submission,
        awardedPoints,
        updatedStreak,
        awardedBadges,
      };
    });

    return apiSuccess({
      submissionId: result.submission.id,
      verdict: result.submission.verdict,
      runtimeMs: result.submission.runtimeMs,
      memoryKb: result.submission.memoryKb,
      passedTests: result.submission.passedTests,
      totalTests: result.submission.totalTests,
      stdout: result.submission.stdout,
      stderr: result.submission.stderr,
      compileOutput: result.submission.compileOutput,
      awardedPoints: result.awardedPoints,
      streak: result.updatedStreak,
      badges: result.awardedBadges,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("[submit] failed", error);
      return apiError("Failed to submit code", 500);
    }

    console.error("[submit] failed with unknown error");
    return apiError("Failed to submit code", 500);
  }
}

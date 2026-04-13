import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return apiError("Unauthorized", 401);
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(Number(searchParams.get("page") ?? "1"), 1);
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit") ?? "20"), 1),
      100,
    );

    const where = {
      userId: session.user.id,
    };

    const [total, submissions] = await Promise.all([
      prisma.submission.count({ where }),
      prisma.submission.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          problem: {
            select: {
              slug: true,
              title: true,
              difficulty: true,
            },
          },
          contest: {
            select: {
              slug: true,
              title: true,
            },
          },
        },
      }),
    ]);

    const data = submissions.map((submission) => ({
      id: submission.id,
      verdict: submission.verdict,
      language: submission.language,
      runtimeMs: submission.runtimeMs,
      memoryKb: submission.memoryKb,
      passedTests: submission.passedTests,
      totalTests: submission.totalTests,
      createdAt: submission.createdAt,
      problem: submission.problem,
      contest: submission.contest,
      kind: submission.kind,
    }));

    return apiSuccess(data, {
      total,
      page,
      limit,
    });
  } catch {
    return apiError("Failed to load submissions", 500);
  }
}

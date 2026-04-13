import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { evaluateTestCases } from "@/lib/judge0";
import { parseTestCases } from "@/lib/problem-json";
import { prisma } from "@/lib/prisma";
import { takeRateLimit } from "@/lib/rate-limit";
import { runCodeSchema } from "@/lib/validators";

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

    const runRateLimit = takeRateLimit({
      key: `run:${session.user.id}`,
      limit: 40,
      windowMs: 60_000,
    });

    if (!runRateLimit.success) {
      return apiError("Rate limit exceeded. Please try again shortly.", 429);
    }

    const body = (await request.json()) as unknown;
    const parsed = runCodeSchema.safeParse(body);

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
        sampleTests: true,
        timeLimitMs: true,
        memoryLimitKb: true,
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    const sampleTests = parseTestCases(problem.sampleTests);
    if (sampleTests.length === 0) {
      return apiError("No sample tests configured", 400);
    }

    const evaluation = await evaluateTestCases({
      language: parsed.data.language,
      sourceCode: parsed.data.sourceCode,
      testCases: sampleTests,
      timeLimitSec: Math.max(problem.timeLimitMs / 1000, 1),
      memoryLimitKb: problem.memoryLimitKb,
    });

    return apiSuccess(evaluation);
  } catch {
    return apiError("Failed to run code", 500);
  }
}

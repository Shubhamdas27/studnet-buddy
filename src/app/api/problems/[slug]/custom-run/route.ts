import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { executeWithCustomInput } from "@/lib/judge0";
import { prisma } from "@/lib/prisma";
import { takeRateLimit } from "@/lib/rate-limit";
import { customRunSchema } from "@/lib/validators";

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

    const customRunRateLimit = takeRateLimit({
      key: `custom-run:${session.user.id}`,
      limit: 60,
      windowMs: 60_000,
    });

    if (!customRunRateLimit.success) {
      return apiError("Rate limit exceeded. Please try again shortly.", 429);
    }

    const body = (await request.json()) as unknown;
    const parsed = customRunSchema.safeParse(body);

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
        timeLimitMs: true,
        memoryLimitKb: true,
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    const result = await executeWithCustomInput({
      language: parsed.data.language,
      sourceCode: parsed.data.sourceCode,
      stdin: parsed.data.stdin,
      timeLimitSec: Math.max(problem.timeLimitMs / 1000, 1),
      memoryLimitKb: problem.memoryLimitKb,
    });

    return apiSuccess(result);
  } catch {
    return apiError("Failed to run custom input", 500);
  }
}

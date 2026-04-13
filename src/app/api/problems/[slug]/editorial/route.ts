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

    const problem = await prisma.problem.findUnique({
      where: {
        slug,
      },
      select: {
        slug: true,
        title: true,
        editorial: {
          select: {
            markdown: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    return apiSuccess({
      slug: problem.slug,
      title: problem.title,
      markdown: problem.editorial?.markdown ?? "",
      updatedAt: problem.editorial?.updatedAt ?? null,
    });
  } catch {
    return apiError("Failed to load editorial", 500);
  }
}

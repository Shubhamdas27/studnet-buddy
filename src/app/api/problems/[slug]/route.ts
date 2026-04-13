import { apiError, apiSuccess } from "@/lib/api";
import { parseStarterCode, parseTestCases } from "@/lib/problem-json";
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
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        editorial: {
          select: {
            markdown: true,
          },
        },
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    return apiSuccess({
      id: problem.id,
      slug: problem.slug,
      title: problem.title,
      description: problem.description,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      constraints: problem.constraints,
      hints: problem.hints,
      difficulty: problem.difficulty,
      companies: problem.companies,
      topics: problem.topics,
      acceptedCount: problem.acceptedCount,
      submissionCount: problem.submissionCount,
      starterCode: parseStarterCode(problem.starterCode),
      sampleTests: parseTestCases(problem.sampleTests),
      tags: problem.tags.map((item) => ({
        name: item.tag.name,
        category: item.tag.category,
      })),
      editorial: problem.editorial?.markdown ?? "",
    });
  } catch {
    return apiError("Failed to load problem", 500);
  }
}

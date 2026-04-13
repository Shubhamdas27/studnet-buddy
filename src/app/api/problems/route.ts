import { Difficulty, Prisma } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_DIFFICULTIES: Difficulty[] = ["EASY", "MEDIUM", "HARD"];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(Number(searchParams.get("page") ?? "1"), 1);
    const limit = Math.min(
      Math.max(Number(searchParams.get("limit") ?? "20"), 1),
      100,
    );

    const difficultyParam = searchParams.get("difficulty");
    const difficulty = VALID_DIFFICULTIES.includes(
      difficultyParam as Difficulty,
    )
      ? (difficultyParam as Difficulty)
      : undefined;

    const query = searchParams.get("query")?.trim();
    const company = searchParams.get("company")?.trim();
    const topic = searchParams.get("topic")?.trim();
    const tags = (searchParams.get("tags") ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const where: Prisma.ProblemWhereInput = {};

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (company) {
      where.companies = {
        has: company,
      };
    }

    if (topic) {
      where.topics = {
        has: topic,
      };
    }

    if (query) {
      where.OR = [
        {
          title: {
            contains: query,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: query,
            mode: "insensitive",
          },
        },
      ];
    }

    if (tags.length > 0) {
      where.tags = {
        some: {
          tag: {
            name: {
              in: tags,
            },
          },
        },
      };
    }

    const [total, problems] = await Promise.all([
      prisma.problem.count({ where }),
      prisma.problem.findMany({
        where,
        orderBy: [{ difficulty: "asc" }, { title: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          companies: true,
          topics: true,
          acceptedCount: true,
          submissionCount: true,
          tags: {
            select: {
              tag: {
                select: {
                  name: true,
                  category: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const session = await getAuthSession();
    const solvedProblemIds = new Set<string>();

    if (session?.user?.id) {
      const acceptedProblems = await prisma.submission.findMany({
        where: {
          userId: session.user.id,
          verdict: "AC",
          problemId: {
            in: problems.map((problem) => problem.id),
          },
        },
        select: {
          problemId: true,
        },
        distinct: ["problemId"],
      });

      for (const solved of acceptedProblems) {
        solvedProblemIds.add(solved.problemId);
      }
    }

    const serialized = problems.map((problem) => ({
      id: problem.id,
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty,
      companies: problem.companies,
      topics: problem.topics,
      acceptedCount: problem.acceptedCount,
      submissionCount: problem.submissionCount,
      solved: solvedProblemIds.has(problem.id),
      tags: problem.tags.map((entry) => entry.tag),
    }));

    return apiSuccess(serialized, {
      total,
      page,
      limit,
    });
  } catch {
    return apiError("Failed to load problems", 500);
  }
}

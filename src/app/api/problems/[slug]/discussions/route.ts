import { apiError, apiSuccess } from "@/lib/api";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { discussionSchema } from "@/lib/validators";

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
        id: true,
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    const posts = await prisma.discussionPost.findMany({
      where: {
        problemId: problem.id,
        parentId: null,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
      include: {
        user: {
          select: {
            handle: true,
            name: true,
          },
        },
        replies: {
          include: {
            user: {
              select: {
                handle: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    return apiSuccess(
      posts.map((post) => ({
        id: post.id,
        content: post.content,
        createdAt: post.createdAt,
        user: {
          handle: post.user.handle,
          name: post.user.name,
        },
        replies: post.replies.map((reply) => ({
          id: reply.id,
          content: reply.content,
          createdAt: reply.createdAt,
          user: {
            handle: reply.user.handle,
            name: reply.user.name,
          },
        })),
      })),
    );
  } catch {
    return apiError("Failed to load discussions", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;

    const session = await getAuthSession();
    if (!session?.user?.id) {
      return apiError("Unauthorized", 401);
    }

    const problem = await prisma.problem.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
      },
    });

    if (!problem) {
      return apiError("Problem not found", 404);
    }

    const body = (await request.json()) as unknown;
    const parsed = discussionSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message ?? "Invalid payload",
        400,
      );
    }

    if (parsed.data.parentId) {
      const parent = await prisma.discussionPost.findFirst({
        where: {
          id: parsed.data.parentId,
          problemId: problem.id,
        },
      });

      if (!parent) {
        return apiError("Parent discussion not found", 404);
      }
    }

    const created = await prisma.discussionPost.create({
      data: {
        problemId: problem.id,
        userId: session.user.id,
        parentId: parsed.data.parentId,
        content: parsed.data.content,
      },
      include: {
        user: {
          select: {
            handle: true,
            name: true,
          },
        },
      },
    });

    return apiSuccess({
      id: created.id,
      content: created.content,
      createdAt: created.createdAt,
      parentId: created.parentId,
      user: created.user,
    });
  } catch {
    return apiError("Failed to create discussion post", 500);
  }
}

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

    const content = await prisma.contentItem.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        markdown: true,
        sourceUrl: true,
        type: true,
        publishedAt: true,
      },
    });

    if (!content) {
      return apiError("Content not found", 404);
    }

    return apiSuccess(content);
  } catch {
    return apiError("Failed to load content", 500);
  }
}

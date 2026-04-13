import { ContentType } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const ALLOWED_TYPES: ContentType[] = [
  "ROADMAP",
  "COMPANY_GUIDE",
  "RESUME_TIPS",
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");

    const where =
      typeParam && ALLOWED_TYPES.includes(typeParam as ContentType)
        ? { type: typeParam as ContentType }
        : {
            type: {
              in: ALLOWED_TYPES,
            },
          };

    const content = await prisma.contentItem.findMany({
      where,
      orderBy: {
        publishedAt: "desc",
      },
      take: 100,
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

    return apiSuccess(content);
  } catch {
    return apiError("Failed to load placement content", 500);
  }
}

import Link from "next/link";

import { ContentType } from "@prisma/client";

import { GlassCard } from "@/components/ui/glass-card";
import { prisma } from "@/lib/prisma";

const TYPE_LABEL: Record<ContentType, string> = {
  NEWS: "News",
  ROADMAP: "Roadmap",
  COMPANY_GUIDE: "Company Guide",
  RESUME_TIPS: "Resume Tips",
};

export default async function PlacementHubPage() {
  const content = await prisma.contentItem.findMany({
    where: {
      type: {
        in: ["ROADMAP", "COMPANY_GUIDE", "RESUME_TIPS"],
      },
    },
    orderBy: {
      publishedAt: "desc",
    },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">Placement Content Hub</h1>
        <p className="text-sm text-zinc-400">
          Structured prep resources: DSA roadmaps, company guides, and resume
          strategies.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {content.map((item) => (
          <GlassCard key={item.id} className="p-5">
            <span className="inline-flex rounded-full border border-[#814ac8]/40 bg-[#814ac8]/10 px-2 py-1 text-xs text-[#df7afe]">
              {TYPE_LABEL[item.type]}
            </span>
            <h2 className="mt-3 text-lg font-semibold text-white">
              {item.title}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">{item.summary}</p>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-zinc-500">
                {item.publishedAt.toLocaleDateString("en-IN")}
              </p>
              <Link
                href={`/placement-hub/${item.slug}`}
                className="text-sm font-medium text-[#df7afe] hover:text-[#f2b8ff]"
              >
                Open Guide →
              </Link>
            </div>
          </GlassCard>
        ))}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { Figtree } from "next/font/google";

import { SiteFooter } from "@/components/layout/site-footer";
import { TopNav } from "@/components/layout/top-nav";
import { AuthProvider } from "@/components/providers/auth-provider";
import { getAuthSession } from "@/lib/auth";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "PlacementPrep",
  description:
    "Full-stack LeetCode clone for Indian college students preparing for placements.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getAuthSession();

  return (
    <html lang="en">
      <body
        className={`${figtree.variable} min-h-screen bg-black font-sans text-zinc-100 antialiased`}
      >
        <AuthProvider session={session}>
          <div className="relative min-h-screen overflow-x-hidden">
            <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_10%_10%,rgba(129,74,200,0.24),transparent_40%),radial-gradient(circle_at_85%_30%,rgba(223,122,254,0.20),transparent_35%),radial-gradient(circle_at_50%_95%,rgba(129,74,200,0.15),transparent_40%)]" />
            <TopNav />
            <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              {children}
            </main>
            <SiteFooter />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

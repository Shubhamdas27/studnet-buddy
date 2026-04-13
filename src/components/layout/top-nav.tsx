"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/problems", label: "Problems" },
  { href: "/contests", label: "Contests" },
  { href: "/leaderboards/global", label: "Leaderboards" },
  { href: "/news", label: "News" },
  { href: "/placement-hub", label: "Placement Hub" },
  { href: "/submissions", label: "Submissions" },
] as const;

function getNavigationHref(href: string, isAuthenticated: boolean): string {
  if (isAuthenticated) {
    return href;
  }

  return `/login?callbackUrl=${encodeURIComponent(href)}`;
}

export function TopNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.user?.id);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6 lg:px-8">
      <div className="navbar-shell mx-auto w-full max-w-7xl rounded-[999px]">
        <div className="flex items-center justify-between gap-4 px-3 py-2.5 sm:px-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] text-sm font-black text-white">
              PP
            </span>
            <span className="bg-gradient-to-r from-[#814ac8] to-[#df7afe] bg-clip-text text-transparent">
              PlacementPrep
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 lg:flex">
            {LINKS.map((link) => {
              const isActive =
                isAuthenticated &&
                (pathname === link.href || pathname.startsWith(`${link.href}/`));
              const href = getNavigationHref(link.href, isAuthenticated);

              return (
                <Link
                  key={link.href}
                  href={href}
                  className={cn(
                    "nav-pill-link inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium",
                    isActive
                      ? "nav-pill-link-active"
                      : isAuthenticated
                        ? "text-zinc-300 hover:bg-white/10 hover:text-white"
                        : "nav-pill-link-locked",
                  )}
                  aria-label={
                    isAuthenticated
                      ? link.label
                      : `${link.label} (Login required)`
                  }
                  title={isAuthenticated ? undefined : "Login required"}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span>{link.label}</span>
                  {!isAuthenticated ? (
                    <span className="text-[10px] text-[#df7afe]" aria-hidden>
                      ●
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  href={`/profiles/${session?.user?.handle ?? "me"}`}
                  className="hidden rounded-full border border-[#814ac8]/60 px-3 py-1.5 text-sm text-[#df7afe] hover:bg-[#814ac8]/10 sm:inline-flex"
                >
                  @{session?.user?.handle ?? "profile"}
                </Link>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-3 py-1.5 text-sm font-semibold text-white shadow-lg shadow-[#814ac8]/30"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-[#2b2b2b] px-3 py-1.5 text-sm text-zinc-200 hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-3 py-1.5 text-sm font-semibold text-white shadow-lg shadow-[#814ac8]/30"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-2 w-full max-w-7xl lg:hidden">
        {!isAuthenticated ? (
          <p className="px-2 pb-1 text-[11px] text-zinc-400">
            Login karo, phir sab sections unlock ho jayenge.
          </p>
        ) : null}

        <nav className="navbar-shell flex gap-1.5 overflow-x-auto rounded-[999px] px-2 py-2">
          {LINKS.map((link) => {
            const isActive =
              isAuthenticated &&
              (pathname === link.href || pathname.startsWith(`${link.href}/`));
            const href = getNavigationHref(link.href, isAuthenticated);

            return (
              <Link
                key={`mobile-${link.href}`}
                href={href}
                className={cn(
                  "nav-pill-link whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium",
                  isActive
                    ? "nav-pill-link-active"
                    : isAuthenticated
                      ? "text-zinc-300 hover:bg-white/10 hover:text-white"
                      : "nav-pill-link-locked",
                )}
                aria-label={
                  isAuthenticated
                    ? link.label
                    : `${link.label} (Login required)`
                }
                aria-current={isActive ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

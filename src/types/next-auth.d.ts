import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      handle?: string;
      collegeName?: string;
    };
  }

  interface User {
    id: string;
    handle?: string;
    collegeName?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    handle?: string;
    collegeName?: string;
  }
}

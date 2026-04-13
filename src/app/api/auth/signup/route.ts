import bcrypt from "bcryptjs";

import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message ?? "Invalid signup payload",
        400,
      );
    }

    const email = parsed.data.email.toLowerCase();
    const handle = parsed.data.handle.toLowerCase();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { handle }],
      },
      select: {
        email: true,
        handle: true,
      },
    });

    if (existingUser?.email === email) {
      return apiError("Email already exists", 409);
    }

    if (existingUser?.handle === handle) {
      return apiError("Handle already taken", 409);
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const college = await prisma.college.upsert({
      where: { name: parsed.data.collegeName.trim() },
      update: {},
      create: {
        name: parsed.data.collegeName.trim(),
      },
      select: {
        id: true,
      },
    });

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        handle,
        passwordHash,
        collegeId: college.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        handle: true,
      },
    });

    return apiSuccess(user);
  } catch {
    return apiError("Failed to create account", 500);
  }
}

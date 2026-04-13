import { NextResponse } from "next/server";

export type ApiMeta = {
  total?: number;
  page?: number;
  limit?: number;
};

export function apiSuccess<T>(data: T, meta?: ApiMeta) {
  return NextResponse.json({
    success: true,
    data,
    error: null,
    meta: meta ?? null,
  });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json(
    {
      success: false,
      data: null,
      error: message,
      meta: null,
    },
    { status },
  );
}

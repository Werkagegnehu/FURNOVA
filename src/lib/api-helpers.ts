import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser, type SessionUser } from "./auth";

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return apiError(first?.message || "Validation failed", 400, error.issues);
  }
  if (error instanceof Error) {
    console.error("[FURNOVA API Error]", error);
    return apiError(error.message || "Unexpected server error", 500);
  }
  return apiError("Unexpected server error", 500);
}

export async function requireAuthenticatedUser(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: apiError("Authentication required.", 401) };
  }
  return { user };
}

export async function requireAdminUser(): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: apiError("Authentication required.", 401) };
  }
  if (user.role !== "ADMIN") {
    return { error: apiError("Administrator privileges required.", 403) };
  }
  return { user };
}

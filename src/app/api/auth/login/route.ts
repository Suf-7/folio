import { cookies } from "next/headers";
import { authenticate } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await authenticate(body.email, body.password);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return Response.json({ user });
  } catch (error) {
    return jsonError(error);
  }
}

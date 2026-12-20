import { cookies } from "next/headers";
import { registerUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await registerUser(body.name, body.email, body.password);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

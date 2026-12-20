import { listUsersExcept, requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const user = await requireUser();
    const users = await listUsersExcept(user.id);
    return Response.json({ users });
  } catch (error) {
    return jsonError(error);
  }
}

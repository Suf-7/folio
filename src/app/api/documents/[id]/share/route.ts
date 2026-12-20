import { requireUser } from "@/lib/auth";
import { listShares, revokeShare, shareDocument } from "@/lib/documents";
import { jsonError } from "@/lib/http";

export async function GET(_request: Request, ctx: RouteContext<"/api/documents/[id]/share">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const shares = await listShares(id, user);
    return Response.json({ shares });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, ctx: RouteContext<"/api/documents/[id]/share">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await request.json();
    const share = await shareDocument(id, user, body.email, body.role);
    return Response.json({ share });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/documents/[id]/share">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await request.json();
    if (typeof body.userId !== "string" || !body.userId) {
      throw new Error("Choose a person to remove.");
    }
    await revokeShare(id, user, body.userId);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

import { requireUser } from "@/lib/auth";
import { deleteDocument, getDocumentAccess, updateDocument } from "@/lib/documents";
import { jsonError } from "@/lib/http";

export async function GET(_request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const result = await getDocumentAccess(id, user.id);
    if (!result) {
      return Response.json({ error: "Document not found." }, { status: 404 });
    }
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await request.json();
    const document = await updateDocument(id, user, body);
    return Response.json({ document });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/documents/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    await deleteDocument(id, user);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

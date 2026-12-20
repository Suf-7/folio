import { requireUser } from "@/lib/auth";
import { createDocument, listDocuments } from "@/lib/documents";
import { jsonError } from "@/lib/http";

export async function GET() {
  try {
    const user = await requireUser();
    const documents = await listDocuments(user.id);
    return Response.json({ documents });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json().catch(() => ({}));
    const document = await createDocument(user, body);
    return Response.json({ document }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

import { requireUser } from "@/lib/auth";
import { createDocument } from "@/lib/documents";
import { jsonError } from "@/lib/http";
import { importFileToDocument } from "@/lib/import";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new Error("Choose a file to import.");
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const imported = await importFileToDocument({
      name: file.name,
      size: file.size,
      buffer,
    });
    const document = await createDocument(user, imported);
    return Response.json({ document }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

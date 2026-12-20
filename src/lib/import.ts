import mammoth from "mammoth";
import { marked } from "marked";
import { sanitizeImportedHtml, textToHtml } from "./html";
import { assertAllowedUpload, titleFromFilename } from "./validation";

export async function importFileToDocument(file: {
  name: string;
  size: number;
  buffer: Buffer;
}): Promise<{ title: string; content: string }> {
  const extension = assertAllowedUpload(file.name, file.size);
  let html = "";

  if (extension === ".txt") {
    html = textToHtml(file.buffer.toString("utf8"));
  } else if (extension === ".md") {
    html = await marked.parse(file.buffer.toString("utf8"));
  } else {
    const result = await mammoth.convertToHtml({ buffer: file.buffer });
    html = result.value;
  }

  const content = sanitizeImportedHtml(html).trim() || "<p></p>";
  return {
    title: titleFromFilename(file.name),
    content,
  };
}

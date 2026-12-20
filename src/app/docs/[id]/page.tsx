import { EditorApp } from "@/components/EditorApp";

export default async function DocumentPage({ params }: PageProps<"/docs/[id]">) {
  const { id } = await params;
  return <EditorApp documentId={id} />;
}

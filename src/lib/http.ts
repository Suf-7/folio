export function errorStatus(error: unknown): number {
  if (error && typeof error === "object" && "status" in error) {
    const status = Number((error as { status: number }).status);
    if (status >= 400 && status < 600) return status;
  }
  return 400;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong.";
}

export function jsonError(error: unknown) {
  return Response.json({ error: errorMessage(error) }, { status: errorStatus(error) });
}

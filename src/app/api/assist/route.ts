import { connection } from "next/server";
import { documentChecksEnabled } from "@/lib/integrations/checks";

export async function POST() {
  await connection();
  return Response.json(
    {
      ok: false,
      configured: documentChecksEnabled(),
      message: documentChecksEnabled()
        ? "Document checks run from an upload. This address does not send a file."
        : "Document checks are off. Nothing was sent.",
    },
    { status: 501 },
  );
}

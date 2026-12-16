import { connection } from "next/server";

const TODOS = [
  "Build the pack PDF from the client's checklist and the documents stored for this candidate.",
  "Email that pack to the tenant pack_destination_email. Do not send from this stub.",
  "Set mobilisation_pack_sent to YES and pack_sent_at to the send time.",
];

async function stub(id: string) {
  await connection();
  return Response.json(
    {
      ok: false,
      sent: false,
      candidateId: id,
      message: "No email was sent. Build Mobe Pack is not switched on.",
      todos: TODOS,
    },
    { status: 501 },
  );
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return stub(id);
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return stub(id);
}

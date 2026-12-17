"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { wouldHaveSigning } from "@/lib/engine/copy";
import { recordEvent } from "@/lib/engine/events";
import { advanceMobilisation, setMobilisationControl } from "@/lib/engine/run";
import { safeOrigin } from "@/lib/http/origin";
import { priceFor, paymentsConfigured } from "@/lib/integrations/billing";
import { sendEnvelope, signingConfigured } from "@/lib/integrations/sign";
import { queueEmail } from "./outbox";
import { parseRefereeFields } from "@/lib/references/people";
import { buildPackZip } from "./pack";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";

export type FormState = { message: string } | null;

const nameSchema = z.string().trim().min(1, "Add a name").max(160);
const uuidSchema = z.string().uuid("Choose an item from the list.");

function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the form.";
}

export async function saveClient(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const parsed = nameSchema.safeParse(form.get("name"));
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("clients").insert({
    tenant_id: session.profile.tenant_id,
    name: parsed.data,
  });
  if (error) return { message: "That could not be saved." };
  revalidatePath("/app/setup");
  return { message: "Saved." };
}

export async function saveSite(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const parsed = z
    .object({ clientId: uuidSchema, name: nameSchema })
    .safeParse({ clientId: form.get("clientId"), name: form.get("name") });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("sites").insert({
    tenant_id: session.profile.tenant_id,
    client_id: parsed.data.clientId,
    name: parsed.data.name,
  });
  if (error) return { message: "That could not be saved." };
  revalidatePath("/app/setup");
  return { message: "Saved." };
}

export async function saveRole(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const parsed = nameSchema.safeParse(form.get("name"));
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("roles").insert({
    tenant_id: session.profile.tenant_id,
    name: parsed.data,
  });
  if (error) return { message: "That could not be saved." };
  revalidatePath("/app/setup");
  return { message: "Saved." };
}

export async function saveTemplate(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const parsed = z
    .object({
      name: nameSchema,
      clientId: uuidSchema,
      siteId: uuidSchema,
      roleId: uuidSchema,
    })
    .safeParse({
      name: form.get("name"),
      clientId: form.get("clientId"),
      siteId: form.get("siteId"),
      roleId: form.get("roleId"),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("templates").insert({
    tenant_id: session.profile.tenant_id,
    name: parsed.data.name,
    client_id: parsed.data.clientId,
    site_id: parsed.data.siteId,
    role_id: parsed.data.roleId,
  });
  if (error) return { message: "Add a client, a site and a job role first." };
  revalidatePath("/app/setup");
  return { message: "Saved." };
}

export async function saveTemplateItem(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const parsed = z
    .object({
      templateId: uuidSchema,
      section: z.string().trim().min(1, "Add a section").max(80),
      title: z.string().trim().min(1, "Add a checklist item").max(160),
      actor: z.enum(["bot", "person"]),
      kind: z.enum(["task", "document", "medical", "background", "contract", "pack"]),
      sectionOrder: z.coerce.number().int().min(0).max(99),
      itemOrder: z.coerce.number().int().min(0).max(199),
    })
    .safeParse({
      templateId: form.get("templateId"),
      section: form.get("section"),
      title: form.get("title"),
      actor: form.get("actor"),
      kind: form.get("kind"),
      sectionOrder: form.get("sectionOrder") || 0,
      itemOrder: form.get("itemOrder") || 0,
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("template_items").insert({
    tenant_id: session.profile.tenant_id,
    template_id: parsed.data.templateId,
    section_label: parsed.data.section,
    section_order: parsed.data.sectionOrder,
    item_order: parsed.data.itemOrder,
    title: parsed.data.title,
    actor: parsed.data.actor,
    kind: parsed.data.kind,
    requires_document: form.get("requiresDocument") === "on" || parsed.data.kind === "document",
  });
  if (error) return { message: "That checklist item could not be saved." };
  revalidatePath(`/app/setup/${parsed.data.templateId}`);
  return { message: "Saved." };
}

export async function deleteTemplateItem(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  if (!canWriteSetup(session.profile.role) || !z.string().uuid().safeParse(itemId).success) {
    redirect(`/app/setup/${templateId}`);
  }
  await session.supabase.from("template_items").delete().eq("id", itemId);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function saveCandidate(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Add a name").max(120),
      email: z.string().trim().email("Use an email address").max(200).or(z.literal("")),
      phone: z.string().trim().max(40).optional().or(z.literal("")),
    })
    .safeParse({
      fullName: form.get("fullName"),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const referees = parseRefereeFields(form);
  if (!referees.ok) return { message: referees.message };
  const inserted = await session.supabase
    .from("candidates")
    .insert({
      tenant_id: session.profile.tenant_id,
      full_name: parsed.data.fullName,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
    })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) return { message: "That person could not be saved." };
  const saved = await session.supabase.from("referees").insert(
    referees.rows.map((row) => ({
      tenant_id: session.profile.tenant_id,
      candidate_id: inserted.data.id,
      first_name: row.firstName,
      surname: row.surname,
      company: row.company,
      position_title: row.position,
      email: row.email || null,
      mobile: row.mobile || null,
    })),
  );
  if (saved.error) return { message: "The person was saved, but the referees were not. Open the person and add them." };
  revalidatePath("/app/people");
  return { message: "Saved." };
}

export async function updateCandidate(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const id = uuidSchema.safeParse(form.get("candidateId"));
  if (!id.success) return { message: "That person could not be found." };
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Add a name").max(120),
      email: z.string().trim().email("Use an email address").max(200).or(z.literal("")),
      phone: z.string().trim().max(40).optional().or(z.literal("")),
    })
    .safeParse({
      fullName: form.get("fullName"),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const referees = parseRefereeFields(form);
  if (!referees.ok) return { message: referees.message };
  const updated = await session.supabase
    .from("candidates")
    .update({
      full_name: parsed.data.fullName,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
    })
    .eq("id", id.data);
  if (updated.error) return { message: "That person could not be saved." };
  for (const row of referees.rows) {
    const payload = {
      tenant_id: session.profile.tenant_id,
      candidate_id: id.data,
      first_name: row.firstName,
      surname: row.surname,
      company: row.company,
      position_title: row.position,
      email: row.email || null,
      mobile: row.mobile || null,
    };
    const validId = row.id && z.string().uuid().safeParse(row.id).success ? row.id : "";
    const result = validId
      ? await session.supabase.from("referees").update(payload).eq("id", validId).eq("candidate_id", id.data)
      : await session.supabase.from("referees").insert(payload);
    if (result.error) return { message: "The referees could not be saved." };
  }
  revalidatePath("/app/people");
  revalidatePath(`/app/people/${id.data}`);
  return { message: "Saved." };
}

export async function saveDocumentPattern(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const pattern = z.string().trim().min(3, "Add a pattern.").max(180).safeParse(form.get("pattern"));
  if (!pattern.success) return { message: firstIssue(pattern.error) };
  const saved = await session.supabase.rpc("save_document_pattern", { p_pattern: pattern.data });
  if (saved.error) return { message: "That pattern could not be saved. Use the tokens and avoid slashes." };
  revalidatePath("/app/setup");
  return { message: "Saved. The next upload uses this name." };
}

export async function startMobilisation(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      candidateId: uuidSchema,
      templateId: uuidSchema,
      startOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
    })
    .safeParse({
      candidateId: form.get("candidateId"),
      templateId: form.get("templateId"),
      startOn: String(form.get("startOn") ?? ""),
    });
  if (!parsed.success) return { message: "Choose a person and a template." };
  const started = await session.supabase.rpc("start_mobilisation", {
    p_candidate: parsed.data.candidateId,
    p_template: parsed.data.templateId,
    p_start: parsed.data.startOn || null,
  });
  if (started.error || !started.data) return { message: "Add a template first." };
  await setMobilisationControl(session.supabase, String(started.data), "deploy");
  revalidatePath("/app/mobilisation");
  redirect(`/app/mobilisation/${started.data}`);
}

async function controlMobilisation(form: FormData, control: "deploy" | "pause" | "archive") {
  const session = await requireDesk();
  const mobilisationId = String(form.get("mobilisationId") ?? "");
  const back = `/app/mobilisation/${mobilisationId}`;
  if (session.profile.role === "candidate") redirect("/app/mobilisation");
  if (!z.string().uuid().safeParse(mobilisationId).success) redirect("/app/mobilisation");
  await setMobilisationControl(session.supabase, mobilisationId, control);
  revalidatePath(back);
  revalidatePath("/app/mobilisation");
  redirect(back);
}

export async function deployMobilisation(form: FormData) {
  await controlMobilisation(form, "deploy");
}

export async function pauseMobilisation(form: FormData) {
  await controlMobilisation(form, "pause");
}

export async function archiveMobilisation(form: FormData) {
  await controlMobilisation(form, "archive");
}

export async function setItemStatus(form: FormData) {
  const session = await requireDesk();
  const mobilisationId = String(form.get("mobilisationId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const status = String(form.get("status") ?? "");
  const back = `/app/mobilisation/${mobilisationId}`;
  if (session.profile.role === "candidate") redirect(back);
  if (!z.string().uuid().safeParse(itemId).success || !["queued", "done", "needs_you"].includes(status)) {
    redirect(`${back}?notice=check`);
  }
  const patch = status === "queued" ? { status, nudge_count: 0, last_nudged_at: null } : { status };
  const { error } = await session.supabase.from("mobilisation_items").update(patch).eq("id", itemId);
  if (error) redirect(`${back}?notice=check`);
  await recordEvent(session.supabase, {
    tenantId: session.profile.tenant_id,
    mobilisationId,
    kind: "done",
    detail: status === "done" ? "The team marked an item done." : "The team sent an item back to the bot.",
  });
  await advanceMobilisation(session.supabase, mobilisationId, { force: true });
  revalidatePath(back);
  redirect(back);
}

export async function savePartnerRequest(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      mobilisationId: uuidSchema,
      itemId: uuidSchema,
      kind: z.enum(["medical", "background"]),
      status: z.enum(["requested", "result"]),
      detail: z.string().trim().max(240).optional().or(z.literal("")),
    })
    .safeParse({
      mobilisationId: form.get("mobilisationId"),
      itemId: form.get("itemId"),
      kind: form.get("kind"),
      status: form.get("status"),
      detail: String(form.get("detail") ?? ""),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("partner_requests").insert({
    tenant_id: session.profile.tenant_id,
    mobilisation_item_id: parsed.data.itemId,
    kind: parsed.data.kind,
    status: parsed.data.status,
    detail: parsed.data.detail || null,
  });
  if (error) return { message: "That could not be saved." };
  if (parsed.data.status === "result") {
    await recordEvent(session.supabase, {
      tenantId: session.profile.tenant_id,
      mobilisationId: parsed.data.mobilisationId,
      kind: "result",
      detail: parsed.data.kind === "medical" ? "Medical result saved." : "Background result saved.",
    });
    await advanceMobilisation(session.supabase, parsed.data.mobilisationId, { force: true });
  }
  revalidatePath(`/app/mobilisation/${parsed.data.mobilisationId}`);
  return { message: "Saved. Cobba Bot moves on from here." };
}

export async function requestSignature(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const mobilisationId = z.string().uuid().safeParse(form.get("mobilisationId"));
  if (!signingConfigured()) {
    let title = "the contract";
    const itemId = z.string().uuid().safeParse(form.get("itemId"));
    if (mobilisationId.success && itemId.success) {
      const item = await session.supabase
        .from("mobilisation_items")
        .select("title")
        .eq("id", itemId.data)
        .eq("mobilisation_id", mobilisationId.data)
        .maybeSingle();
      if (item.data?.title) title = item.data.title;
    }
    if (mobilisationId.success) {
      await recordEvent(session.supabase, {
        tenantId: session.profile.tenant_id,
        mobilisationId: mobilisationId.data,
        kind: "sent",
        detail: wouldHaveSigning(title),
      });
      revalidatePath(`/app/mobilisation/${mobilisationId.data}`);
    }
    return {
      message: "E-sign is not connected. The request is on the timeline. Upload the signed file to finish this item.",
    };
  }
  const parsed = z
    .object({
      email: z.string().trim().email("Use an email address").max(200),
      name: z.string().trim().min(1, "Add a name").max(120),
      note: z.string().trim().min(1, "Add a short note").max(2000),
    })
    .safeParse({ email: form.get("email"), name: form.get("name"), note: form.get("note") });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const sent = await sendEnvelope(parsed.data);
  if (!sent.sent) return { message: "The envelope could not be sent." };
  return { message: "Sent for signing." };
}

export async function inviteTeammate(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can invite people." };
  const parsed = z
    .object({
      email: z.string().trim().email("Use an email address").max(200),
      role: z.enum(["admin", "staff", "candidate"]),
      candidateId: z.string().uuid().or(z.literal("")),
    })
    .safeParse({
      email: form.get("email"),
      role: form.get("role"),
      candidateId: String(form.get("candidateId") ?? ""),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await session.supabase.from("invites").insert({
    tenant_id: session.profile.tenant_id,
    email: parsed.data.email,
    role: parsed.data.role,
    candidate_id: parsed.data.candidateId || null,
    token_hash: tokenHash,
    expires_at: expires,
  });
  if (error) return { message: "The invite could not be saved." };
  const origin = await safeOrigin();
  const link = `${origin}/join?token=${token}`;
  await queueEmail(session.supabase, {
    tenantId: session.profile.tenant_id,
    recipient: parsed.data.email,
    subject: "Your Cobba Bot invite",
    body: `You have been invited to a Cobba Bot account. Open this link within 7 days:\n\n${link}`,
  });
  revalidatePath("/app/team");
  return { message: `Invite saved. Copy this link if email is not connected yet: ${link}` };
}

export async function buildPack(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      mobilisationId: uuidSchema,
      email: z.string().trim().email("Use an email address").max(200).or(z.literal("")),
    })
    .safeParse({
      mobilisationId: form.get("mobilisationId"),
      email: String(form.get("email") ?? "").trim(),
    });
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const mob = await session.supabase
    .from("mobilisations")
    .select("client_name, site_name, role_name")
    .eq("id", parsed.data.mobilisationId)
    .maybeSingle();
  if (!mob.data) return { message: "That mobilisation could not be found." };
  const built = await buildPackZip(session.supabase, {
    tenantId: session.profile.tenant_id,
    mobilisationId: parsed.data.mobilisationId,
    title: `${mob.data.role_name} · ${mob.data.client_name} · ${mob.data.site_name}`,
  });
  if (!built.ok) return { message: built.message };
  if (parsed.data.email) {
    const origin = await safeOrigin();
    await queueEmail(session.supabase, {
      tenantId: session.profile.tenant_id,
      recipient: parsed.data.email,
      subject: "A mobilisation pack is ready",
      body: `A mobilisation pack is ready in Cobba Bot. Sign in to download it:\n\n${origin}/app/mobilisation/${parsed.data.mobilisationId}`,
    });
  }
  revalidatePath(`/app/mobilisation/${parsed.data.mobilisationId}`);
  return {
    message: parsed.data.email
      ? "The pack is stored in Sydney. A link was queued. The file itself stays in Australia."
      : built.message,
  };
}

export async function renameCompany(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role !== "owner") return { message: "Only the owner can rename the company." };
  const parsed = nameSchema.safeParse(form.get("name"));
  if (!parsed.success) return { message: firstIssue(parsed.error) };
  const { error } = await session.supabase.from("tenants").update({ name: parsed.data }).eq("id", session.profile.tenant_id);
  if (error) return { message: "The company name could not be saved." };
  revalidatePath("/app/team");
  return { message: "Saved." };
}

export async function startCheckout(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can do this." };
  const parsed = z.enum(["bronze", "silver", "gold"]).safeParse(form.get("plan"));
  if (!parsed.success) return { message: "Choose a plan." };
  const price = priceFor(parsed.data);
  if (!paymentsConfigured() || !price) {
    return {
      message:
        "Card payments are not connected. Turning them on uses a provider outside Australia, so they stay off until you switch them on.",
    };
  }
  const origin = await safeOrigin();
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": price,
    "line_items[0][quantity]": "1",
    "subscription_data[trial_period_days]": "7",
    success_url: `${origin}/app/billing?notice=started`,
    cancel_url: `${origin}/app/billing?notice=cancelled`,
    client_reference_id: session.profile.tenant_id,
    "metadata[tenant_id]": session.profile.tenant_id,
    "metadata[plan]": parsed.data,
  });
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  if (!response.ok) return { message: "The payment page could not be opened." };
  const payload = (await response.json()) as { url?: string };
  if (!payload.url || !payload.url.startsWith("https://")) return { message: "The payment page could not be opened." };
  redirect(payload.url);
}

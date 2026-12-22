"use server";

import { createHash, randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeOrigin } from "@/lib/http/origin";
import { signInSms } from "@/lib/brand/outbound";
import { sendSms, smsConfigured } from "@/lib/integrations/sms";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { landingAfterSignIn, portalConfirmUrl } from "./landing";
import { requireUser } from "./guard";
import { clearSessionClock, stampFreshSession } from "./session-cookies";

export type FormState = { message: string } | null;
export type MfaState = { message?: string; factorId?: string; qr?: string; secret?: string } | null;

const emailSchema = z.string().trim().email("Use an email address").max(200);
const passwordSchema = z.string().min(10, "Use at least 10 characters").max(200);

function limited(message: string | undefined) {
  return (message ?? "").toLowerCase().includes("rate limited");
}

async function companyForPhone(phone: string) {
  const admin = createAdminClient();
  if (!admin) return "";
  const digits = phone.replace(/[^\d]/g, "");
  const local = digits.startsWith("61") ? `0${digits.slice(2)}` : digits;
  const people = await admin.from("candidates").select("phone, tenant_id").not("phone", "is", null);
  const match = (people.data ?? []).find((row) => {
    const stored = String(row.phone ?? "").replace(/[^\d]/g, "");
    return stored === digits || stored === local || (stored.startsWith("0") && `61${stored.slice(1)}` === digits);
  });
  if (!match?.tenant_id) return "";
  const tenant = await admin.from("tenants").select("name").eq("id", match.tenant_id).maybeSingle();
  return String(tenant.data?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}

async function gateAttempt(email: string) {
  if (!isSupabaseConfigured()) return "Accounts are not connected in this copy.";
  const supabase = await createClient();
  const attempt = await supabase.rpc("register_login_attempt", { p_email: email });
  if (attempt.error) {
    return limited(attempt.error.message)
      ? "Too many attempts. Try again in a few minutes."
      : "Those details were not accepted.";
  }
  return null;
}

export async function signInStaff(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: emailSchema, password: passwordSchema })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Check the form." };
  const blocked = await gateAttempt(parsed.data.email);
  if (blocked) return { message: blocked };
  const supabase = await createClient();
  const signed = await supabase.auth.signInWithPassword(parsed.data);
  if (signed.error) return { message: "Those details were not accepted." };
  await stampFreshSession();
  redirect(await landingAfterSignIn(String(form.get("next") ?? "")));
}

export async function signUpOwner(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Add your name").max(120),
      company: z.string().trim().min(1, "Add a company name").max(160),
      email: emailSchema,
      password: passwordSchema,
    })
    .safeParse({
      fullName: form.get("fullName"),
      company: form.get("company"),
      email: form.get("email"),
      password: form.get("password"),
    });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!isSupabaseConfigured()) return { message: "Accounts are not connected in this copy." };
  const blocked = await gateAttempt(parsed.data.email);
  if (blocked) return { message: blocked };
  const supabase = await createClient();
  const origin = await safeOrigin();
  const created = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: portalConfirmUrl(origin),
      data: { full_name: parsed.data.fullName, company: parsed.data.company },
    },
  });
  if (created.error) {
    if (limited(created.error.message)) return { message: "Too many attempts. Try again in a few minutes." };
    return { message: "The account could not be created." };
  }
  if (!created.data.session) {
    return { message: "Check your email to confirm the account, then log in. The company is stored in Sydney." };
  }
  await stampFreshSession();
  redirect(await landingAfterSignIn());
}

export async function acceptInvite(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Add your name").max(120),
      email: emailSchema,
      password: passwordSchema,
      token: z.string().trim().min(20, "That invite link is not valid.").max(300),
    })
    .safeParse({
      fullName: form.get("fullName"),
      email: form.get("email"),
      password: form.get("password"),
      token: form.get("token"),
    });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!isSupabaseConfigured()) return { message: "Accounts are not connected in this copy." };
  const supabase = await createClient();
  const origin = await safeOrigin();
  const created = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: portalConfirmUrl(origin),
      data: { full_name: parsed.data.fullName, invite: parsed.data.token },
    },
  });
  if (created.error) {
    const detail = `${created.error.message} ${created.error.code ?? ""}`.toLowerCase();
    if (detail.includes("invalid invite")) return { message: "That invite is not valid." };
    if (limited(created.error.message)) return { message: "Too many attempts. Try again in a few minutes." };
    return { message: "The account could not be created." };
  }
  if (!created.data.session) {
    return { message: "Check your email to confirm, then log in." };
  }
  await stampFreshSession();
  redirect(await landingAfterSignIn());
}

export async function sendMagicLink(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { message: "Use an email address." };
  const blocked = await gateAttempt(parsed.data);
  if (blocked) return { message: blocked };
  const supabase = await createClient();
  const origin = await safeOrigin();
  await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: portalConfirmUrl(origin) },
  });
  return { message: "If an account matches, a sign-in link is on the way." };
}

export async function requestSmsCode(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = z.string().trim().min(8, "Add a mobile number").max(40).safeParse(form.get("phone"));
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Add a mobile number." };
  if (!smsConfigured()) return { message: "Text messages are not connected yet. Use the email link." };
  const blocked = await gateAttempt(parsed.data);
  if (blocked) return { message: blocked };
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const hash = createHash("sha256").update(code).digest("hex");
  const supabase = await createClient();
  const stored = await supabase.rpc("store_sms_code", { p_phone: parsed.data, p_code_hash: hash });
  if (stored.error) {
    return {
      message: limited(stored.error.message)
        ? "Too many attempts. Try again in a few minutes."
        : "If an account matches, a text is on the way.",
    };
  }
  if (stored.data === true) {
    const company = await companyForPhone(parsed.data);
    const sent = await sendSms(parsed.data, signInSms(company, code));
    if (!sent) return { message: "The text could not be sent. Use the email link." };
  }
  return { message: "If an account matches, a text is on the way." };
}

export async function verifySmsCode(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      phone: z.string().trim().min(8).max(40),
      code: z.string().trim().regex(/^\d{6}$/, "Enter the 6 digit code."),
    })
    .safeParse({ phone: form.get("phone"), code: form.get("code") });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "That code was not accepted." };
  const hash = createHash("sha256").update(parsed.data.code).digest("hex");
  const supabase = await createClient();
  const consumed = await supabase.rpc("consume_sms_code", { p_phone: parsed.data.phone, p_code_hash: hash });
  const userId = typeof consumed.data === "string" ? consumed.data : null;
  if (!userId) return { message: "That code was not accepted." };
  const admin = createAdminClient();
  if (!admin) return { message: "Text sign-in is not connected yet. Use the email link." };
  const user = await admin.auth.admin.getUserById(userId);
  const email = user.data.user?.email;
  if (!email) return { message: "That code was not accepted." };
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link.data.properties?.hashed_token;
  if (!tokenHash) return { message: "That code was not accepted." };
  const verified = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (verified.error) return { message: "That code was not accepted." };
  await stampFreshSession();
  redirect(await landingAfterSignIn(String(form.get("next") ?? "")));
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { message: "Use an email address." };
  if (!isSupabaseConfigured()) return { message: "Accounts are not connected in this copy." };
  const supabase = await createClient();
  const origin = await safeOrigin();
  await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${origin}/reset-password` });
  return { message: "sent" };
}

export async function updatePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = passwordSchema.safeParse(form.get("password"));
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Use at least 10 characters." };
  if (String(form.get("confirm") ?? "") !== parsed.data) return { message: "Those passwords do not match." };
  if (!isSupabaseConfigured()) return { message: "Accounts are not connected in this copy." };
  const supabase = await createClient();
  const updated = await supabase.auth.updateUser({ password: parsed.data });
  if (updated.error) return { message: "That reset link has expired. Ask for a new one from the log-in page." };
  await stampFreshSession();
  redirect(await landingAfterSignIn());
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  await clearSessionClock();
  redirect("/sign-in");
}

export async function enrollMfa(previous: MfaState): Promise<MfaState> {
  if (previous?.factorId && previous.qr) return previous;
  const session = await requireUser();
  const existing = await session.supabase.auth.mfa.listFactors();
  for (const factor of existing.data?.totp ?? []) {
    if (factor.status !== "verified") {
      await session.supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }
  const enrolled = await session.supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Cobba Bot" });
  if (enrolled.error || !enrolled.data.totp.qr_code) return { message: "The authenticator could not be started." };
  return { factorId: enrolled.data.id, qr: enrolled.data.totp.qr_code, secret: enrolled.data.totp.secret };
}

export async function verifyMfa(_prev: MfaState, form: FormData): Promise<MfaState> {
  const session = await requireUser();
  const factorId = String(form.get("factorId") ?? "");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!factorId || !/^\d{6}$/.test(code)) return { message: "Enter the 6 digit code." };
  const challenge = await session.supabase.auth.mfa.challenge({ factorId });
  if (challenge.error || !challenge.data) return { message: "That code was not accepted." };
  const verified = await session.supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code });
  if (verified.error) return { message: "That code was not accepted." };
  await stampFreshSession();
  redirect(await landingAfterSignIn());
}

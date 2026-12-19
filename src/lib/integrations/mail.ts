import "server-only";

import { randomBytes } from "node:crypto";
import { once } from "node:events";
import net from "node:net";
import tls from "node:tls";

function smtpReady() {
  return Boolean(process.env.SMTP_HOST?.trim());
}

function resendReady() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function mailConfigured() {
  return smtpReady() || resendReady();
}

async function readReply(socket: net.Socket) {
  let data = "";
  for (;;) {
    const chunk = await new Promise<Buffer>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 10000);
      socket.once("data", (buf) => {
        clearTimeout(timer);
        resolve(buf);
      });
      socket.once("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
    data += chunk.toString("utf8");
    const lines = data.split(/\r?\n/).filter(Boolean);
    const last = lines[lines.length - 1] ?? "";
    if (/^\d{3} /.test(last)) return Number(last.slice(0, 3));
  }
}

function dotStuff(text: string) {
  return text.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
}

function senderName(value: string | undefined) {
  const clean = (value || "Onboarding").replace(/[\r\n<>]/g, "").trim().slice(0, 80);
  return clean || "Onboarding";
}

function fromAddress() {
  return (process.env.SMTP_FROM || process.env.RESEND_FROM || "hello@cobbabot.com.au").trim();
}

function attachmentBody(input: { to: string; subject: string; text: string; filename: string; content: Uint8Array; fromName?: string }, from: string) {
  const boundary = `cobba${randomBytes(8).toString("hex")}`;
  const filename = input.filename.replace(/[^\w.\-]+/g, "_").slice(0, 120);
  const encoded = Buffer.from(input.content)
    .toString("base64")
    .replace(/(.{76})/g, "$1\r\n");
  return [
    `From: ${senderName(input.fromName)} <${from}>`,
    `To: <${input.to}>`,
    `Subject: ${input.subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    dotStuff(input.text),
    `--${boundary}`,
    `Content-Type: application/zip; name="${filename}"`,
    "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment; filename="${filename}"`,
    "",
    encoded,
    `--${boundary}--`,
    ".",
  ].join("\r\n");
}

async function deliverSmtp(input: { to: string; subject: string; text: string; fromName?: string; attachment?: { filename: string; content: Uint8Array } }) {
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER ?? "";
  const pass = process.env.SMTP_PASS ?? "";
  const from = fromAddress();
  const implicit = process.env.SMTP_SECURE === "true" || port === 465;
  const socket = implicit
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port });
  socket.setTimeout(10000);
  if (!implicit) await once(socket, "connect");
  else await once(socket, "secureConnect");
  const expect = async (ok: number[]) => {
    const code = await readReply(socket);
    if (!ok.includes(code)) throw new Error("smtp");
  };
  const say = async (line: string, ok: number[]) => {
    socket.write(`${line}\r\n`);
    await expect(ok);
  };
  await expect([220]);
  await say(`EHLO cobbabot.com.au`, [250]);
  let channel: net.Socket = socket;
  if (!implicit) {
    socket.write("STARTTLS\r\n");
    await expect([220]);
    const secure = tls.connect({ socket, servername: host });
    await once(secure, "secureConnect");
    channel = secure;
  }
  const speak = async (line: string, ok: number[]) => {
    channel.write(`${line}\r\n`);
    const code = await readReply(channel);
    if (!ok.includes(code)) throw new Error("smtp");
  };
  await speak("EHLO cobbabot.com.au", [250]);
  if (user) {
    await speak("AUTH LOGIN", [334]);
    await speak(Buffer.from(user).toString("base64"), [334]);
    await speak(Buffer.from(pass).toString("base64"), [235]);
  }
  await speak(`MAIL FROM:<${from}>`, [250]);
  await speak(`RCPT TO:<${input.to}>`, [250, 251]);
  await speak("DATA", [354]);
  const subject = input.subject.replace(/[\r\n]/g, " ").slice(0, 180);
  const body = input.attachment
    ? attachmentBody({ ...input, subject, filename: input.attachment.filename, content: input.attachment.content }, from)
    : [
        `From: ${senderName(input.fromName)} <${from}>`,
        `To: <${input.to}>`,
        `Subject: ${subject}`,
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "",
        dotStuff(input.text),
        ".",
      ].join("\r\n");
  channel.write(`${body}\r\n`);
  const code = await readReply(channel);
  channel.write("QUIT\r\n");
  channel.end();
  if (code !== 250) throw new Error("smtp");
}

async function deliverResend(input: { to: string; subject: string; text: string; fromName?: string; attachment?: { filename: string; content: Uint8Array } }) {
  const key = process.env.RESEND_API_KEY!.trim();
  const from = fromAddress();
  const payload: {
    from: string;
    to: string[];
    subject: string;
    text: string;
    attachments?: { filename: string; content: string }[];
  } = {
    from: `${senderName(input.fromName)} <${from}>`,
    to: [input.to],
    subject: input.subject.replace(/[\r\n]/g, " ").slice(0, 180),
    text: input.text,
  };
  if (input.attachment) {
    payload.attachments = [{
      filename: input.attachment.filename.replace(/[^\w.\-]+/g, "_").slice(0, 120),
      content: Buffer.from(input.attachment.content).toString("base64"),
    }];
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("resend");
}

async function deliver(input: { to: string; subject: string; text: string; fromName?: string; attachment?: { filename: string; content: Uint8Array } }) {
  if (smtpReady()) {
    try {
      await deliverSmtp(input);
      return;
    } catch (error) {
      if (!resendReady()) throw error;
    }
  }
  if (!resendReady()) throw new Error("mail");
  await deliverResend(input);
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  fromName?: string;
  attachment?: { filename: string; content: Uint8Array };
}) {
  if (!mailConfigured()) return { sent: false as const };
  try {
    await deliver(input);
    return { sent: true as const };
  } catch {
    return { sent: false as const };
  }
}

const CODES = ["MC", "HC", "HR", "MR", "LR", "RE", "R", "C"] as const;

export function classFromText(text: string) {
  const upper = text.toUpperCase().replace(/[^A-Z0-9]+/g, " ");
  for (const code of CODES) {
    if (code.length < 2) continue;
    if (new RegExp(`\\b${code}\\b`).test(upper)) return code;
  }
  if (/\bCLASS\s+C\b/.test(upper) || /\bLICEN[CS]E\s+C\b/.test(upper)) return "C";
  if (/\bCLASS\s+R\b/.test(upper)) return "R";
  return "";
}

export function licenceTitle(title: string) {
  return /licen[cs]e|ticket|card/i.test(title);
}

export async function readLicenceClass(image: Buffer) {
  try {
    const read = recognize(image);
    const timed = new Promise<string>((resolve) => {
      setTimeout(() => resolve(""), 8000);
    });
    return await Promise.race([read, timed]);
  } catch {
    return "";
  }
}

async function recognize(image: Buffer) {
  const tesseract = await import("tesseract.js");
  const worker = await tesseract.createWorker("eng");
  try {
    const result = await worker.recognize(image);
    return classFromText(result.data.text || "");
  } finally {
    await worker.terminate();
  }
}

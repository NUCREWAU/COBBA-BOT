import { z } from "zod";

const emailSchema = z.string().trim().email("Use a real email for each referee.").max(200).or(z.literal(""));

export type RefereeInput = {
  id?: string;
  firstName: string;
  surname: string;
  company: string;
  position: string;
  email: string;
  mobile: string;
};

export function parseRefereeRows(rows: RefereeInput[]): { ok: true; rows: RefereeInput[] } | { ok: false; message: string } {
  const filled = rows.filter((row) =>
    [row.firstName, row.surname, row.company, row.position, row.email, row.mobile].some((value) => value.trim()),
  );
  if (filled.length < 2) return { ok: false, message: "Add at least two referees." };
  const clean: RefereeInput[] = [];
  for (const row of filled) {
    const firstName = row.firstName.trim();
    const surname = row.surname.trim();
    const company = row.company.trim();
    const position = row.position.trim();
    const email = row.email.trim();
    const mobile = row.mobile.trim();
    if (!firstName || !surname || !company || !position) {
      return { ok: false, message: "Each referee needs a first name, surname, company and position." };
    }
    if (firstName.length > 80 || surname.length > 80 || company.length > 160 || position.length > 160 || mobile.length > 40) {
      return { ok: false, message: "One of the referee fields is too long." };
    }
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) return { ok: false, message: "Use a real email for each referee." };
    clean.push({
      id: row.id,
      firstName,
      surname,
      company,
      position,
      email: parsedEmail.data,
      mobile,
    });
  }
  return { ok: true, rows: clean };
}

export function parseRefereeFields(form: FormData) {
  const first = form.getAll("refereeFirst").map(String);
  const surname = form.getAll("refereeSurname").map(String);
  const company = form.getAll("refereeCompany").map(String);
  const position = form.getAll("refereePosition").map(String);
  const email = form.getAll("refereeEmail").map(String);
  const mobile = form.getAll("refereeMobile").map(String);
  const ids = form.getAll("refereeId").map(String);
  return parseRefereeRows(
    first.map((_, index) => ({
      id: ids[index] || undefined,
      firstName: first[index] ?? "",
      surname: surname[index] ?? "",
      company: company[index] ?? "",
      position: position[index] ?? "",
      email: email[index] ?? "",
      mobile: mobile[index] ?? "",
    })),
  );
}

import { connection } from "next/server";
import { redirect } from "next/navigation";

export const instant = false;

export default async function LoginPage() {
  await connection();
  redirect("/sign-in");
}

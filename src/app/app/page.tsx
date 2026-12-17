import { redirect } from "next/navigation";

export const instant = false;

export default function AppIndex() {
  redirect("/app/mobilisation");
}

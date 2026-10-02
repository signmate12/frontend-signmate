import { redirect } from "next/navigation";

export default function TranslatePage() {
  redirect("/dashboard?tab=detection");
}

import { redirect } from "next/navigation";
export default function Saved() {
  redirect("/matches?tab=saved");
}

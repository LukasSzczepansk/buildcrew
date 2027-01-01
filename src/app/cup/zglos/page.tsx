import Link from "next/link";
import { redirect } from "next/navigation";
import { LaunchesHeader } from "@/components/launches/launches-header";
import { getCurrentUser } from "@/lib/auth";
import { LAUNCH_CATEGORIES, launchCategoryLabel } from "@/lib/launches";
import { getRequestLocale } from "@/lib/site-server";
import { getJoinData } from "../data";
import { JoinForm } from "../join-form";
import "../cup.css";

export const metadata = {
  title: "Zgłoś projekt | Buildcreww Cup 2027",
  robots: { index: false },
};

export default async function Page() {
  const [u, locale] = await Promise.all([getCurrentUser(), getRequestLocale()]);
  if (!u) redirect("/login?next=/cup/zglos");
  // The cup page explains what is missing: a verified email or an open registration.
  if (!u.emailVerified || u.isSuspended) redirect("/cup");
  const { event, mine, options } = await getJoinData(u.id);
  if (event.phase !== "open") redirect("/cup");
  const en = locale === "en";
  return (
    <>
      <LaunchesHeader section="cup" />
      <main className="cup enter">
        <p>
          <Link className="under" href="/cup">
            {en ? "Back to the cup" : "Wróć do Mistrzostw"}
          </Link>
        </p>
        <h1>{mine ? (en ? "Edit your entry" : "Edytuj zgłoszenie") : en ? "Enter your project" : "Zgłoś projekt"}</h1>
        <JoinForm
          en={en}
          round={event.round}
          username={u.username ?? ""}
          options={options}
          initial={mine}
          categories={LAUNCH_CATEGORIES.map((id) => [id, launchCategoryLabel(id, locale)] as const)}
        />
      </main>
    </>
  );
}

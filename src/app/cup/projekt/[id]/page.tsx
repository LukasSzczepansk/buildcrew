import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { LaunchesHeader } from "@/components/launches/launches-header";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { launchCategoryLabel } from "@/lib/launches";
import { getRequestLocale } from "@/lib/site-server";
import { getEntry } from "../../data";
import "../../cup.css";

type Props = { params: Promise<{ id: string }> };

async function find({ params }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const u = await getCurrentUser();
  const entry = await getEntry(Number(id), u?.id ?? null, Boolean(u && isAdmin(u.email, u.systemRole)));
  if (!entry) notFound();
  return entry;
}

export async function generateMetadata(props: Props) {
  const entry = await find(props);
  return {
    title: entry.title + " | Buildcreww Cup 2027",
    description: entry.pitch,
    alternates: { canonical: "/cup/projekt/" + entry.id },
    ...(entry.status === "in" ? {} : { robots: { index: false } }),
  };
}

export default async function Project(props: Props) {
  const [t, locale] = await Promise.all([find(props), getRequestLocale()]);
  const en = locale === "en";
  const c = (pl: string, eng: string) => (en ? eng : pl);
  const [cover, ...photos] = t.images;
  return (
    <>
      <LaunchesHeader section="cup" />
      <main className="cup project">
        <p>
          <Link className="under" href="/cup?tab=teams">
            {c("Wszyscy uczestnicy", "All teams")}
          </Link>
        </p>
        {t.status !== "in" && (
          <p className="status" role="status">
            {c("Tę stronę widzisz na razie tylko Ty i administratorzy.", "Only you and the admins can see this page for now.")}
          </p>
        )}
        <div className="projectTop">
          <div>
            <small>
              {launchCategoryLabel(t.category, locale)}
              {t.username ? c(", autor: ", ", by ") + "@" + t.username : ""}
            </small>
            <h1>{t.title}</h1>
            <p className="lead">{t.pitch}</p>
            <div className="cupRow">
              <a className="go" href={t.url} target="_blank" rel="noopener noreferrer nofollow">
                {c("Wypróbuj", "Try it")} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              {t.video && (
                <a className="under" href={t.video} target="_blank" rel="noopener noreferrer nofollow">
                  {c("Zobacz film", "Watch the video")}
                </a>
              )}
              {t.own && t.editable && (
                <Link className="under" href="/cup/zglos">
                  {c("Edytuj zgłoszenie", "Edit entry")}
                </Link>
              )}
            </div>
          </div>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="shot first" src={cover} alt={t.title} />
          )}
        </div>
        {t.hint && (
          <section className="hint">
            <h2>{c("Jak wypróbować", "How to try it")}</h2>
            <p>{t.hint}</p>
          </section>
        )}
        {t.about && (
          <section>
            <h2>{c("O projekcie", "About the project")}</h2>
            <p className="about">{t.about}</p>
          </section>
        )}
        {photos.length > 0 && (
          <section>
            <h2>{c("Zdjęcia", "Pictures")}</h2>
            <div className="photos">
              {photos.map((src, i) => (
                <a key={src} href={src} target="_blank">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="shot" src={src} loading="lazy" alt={t.title + " " + (i + 2)} />
                </a>
              ))}
            </div>
          </section>
        )}
        <section>
          <h2>{c("W czym powstał", "Built with")}</h2>
          <p>{t.tools}</p>
        </section>
      </main>
    </>
  );
}

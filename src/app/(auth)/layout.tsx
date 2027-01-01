import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { CrewMap } from "@/components/landing/crew-map";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { getRequestLocale } from "@/lib/site-server";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const locale = await getRequestLocale();
  const en = locale === "en";
  return (
    <div className="grid min-h-screen bg-[var(--bc-surface)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Brand />
          <LanguageSwitcher />
        </div>
        <div className="mx-auto my-auto w-full max-w-[420px] py-12">{children}</div>
        <div className="flex items-center gap-5 text-[13px] text-[var(--bc-faint)]">
          <Link href={en ? "/terms" : "/regulamin"} className="hover:text-[var(--bc-ink)]">{en ? "Terms" : "Regulamin"}</Link>
          <Link href={en ? "/privacy" : "/polityka-prywatnosci"} className="hover:text-[var(--bc-ink)]">{en ? "Privacy Policy" : "Polityka prywatności"}</Link>
        </div>
      </div>
      <aside className="dark bc-bottle hidden flex-col items-center justify-center gap-10 p-12 lg:flex">
        <div className="w-full max-w-[460px]">
          <CrewMap en={en} />
          <p className="mt-9 font-[family-name:var(--bc-font-display)] text-[34px] font-bold leading-[1.05] tracking-[-0.015em]">
            {en ? "One seat is waiting for you." : "Jedno miejsce czeka na Ciebie."}
          </p>
        </div>
      </aside>
    </div>
  );
}

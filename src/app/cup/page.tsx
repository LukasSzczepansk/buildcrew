import { Cup } from "./view";
export const metadata = {
  title: "Buildcreww Cup 2027 | Mistrzostwa Polski Aplikacji",
  alternates: { canonical: "/cup" },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; msg?: string }>;
}) {
  const { tab, msg } = await searchParams;
  return <Cup match={0} tab={tab || "home"} msg={msg} />;
}

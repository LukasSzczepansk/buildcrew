import { Cup } from "../../view";
import { notFound } from "next/navigation";
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
};
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return {
    title: "Buildcreww Cup 2027 · #" + id,
    alternates: { canonical: "/cup/mecz/" + id },
  };
}
export default async function Match({ params, searchParams }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d?$/.test(id)) notFound();
  return <Cup match={Number(id)} tab="games" msg={(await searchParams).msg} />;
}

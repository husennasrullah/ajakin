import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { ListClient } from "./ListClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "list");
  if (!snap) return { title: "Daftar tidak ditemukan" };
  const description = `Mau titip apa? Tulis di daftar "${snap.room.title}". Tanpa daftar akun.`;
  return {
    title: snap.room.title,
    description,
    openGraph: { title: snap.room.title, description, type: "website", locale: "id_ID" },
    // Lists are private-by-link: keep them out of search engines.
    robots: { index: false, follow: false },
  };
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "list");
  if (!snap || snap.room.type !== "list") notFound();
  return <ListClient initial={snap} />;
}

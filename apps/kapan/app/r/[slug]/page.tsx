import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { RoomClient } from "./RoomClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "schedule");
  if (!snap) return { title: "Acara tidak ditemukan" };
  const description = `Pilih tanggal yang kamu bisa buat "${snap.room.title}". Tanpa daftar, langsung isi.`;
  return {
    title: snap.room.title,
    description,
    openGraph: { title: snap.room.title, description, type: "website", locale: "id_ID" },
    // Rooms are private-by-link: keep them out of search engines.
    robots: { index: false, follow: false },
  };
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "schedule");
  if (!snap || snap.room.type !== "schedule") notFound();
  return <RoomClient initial={snap} />;
}

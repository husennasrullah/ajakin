import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { PollClient } from "./PollClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "poll");
  if (!snap) return { title: "Voting tidak ditemukan" };
  const description = `Kasih suaramu buat "${snap.room.title}". Tanpa daftar, langsung vote.`;
  return {
    title: snap.room.title,
    description,
    openGraph: { title: snap.room.title, description, type: "website", locale: "id_ID" },
    // Polls are private-by-link: keep them out of search engines.
    robots: { index: false, follow: false },
  };
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "poll");
  if (!snap || snap.room.type !== "poll") notFound();
  return <PollClient initial={snap} />;
}

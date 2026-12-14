import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { DrawClient } from "./DrawClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "draw");
  if (!snapshot) return { title: "Acakan tidak ditemukan" };
  return {
    title: snapshot.room.title,
    description: `Ikut acakan "${snapshot.room.title}" di Acakin.`,
    robots: { index: false, follow: false },
  };
}

export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "draw");
  if (!snapshot) notFound();
  return <DrawClient initial={snapshot} />;
}

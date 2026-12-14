import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { SignupClient } from "./SignupClient";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "signup");
  return snapshot ? { title: snapshot.room.title, description: `Ikut kegiatan "${snapshot.room.title}".`, robots: { index: false, follow: false } } : { title: "Daftar tidak ditemukan" };
}
export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "signup");
  if (!snapshot) notFound();
  return <SignupClient initial={snapshot} />;
}

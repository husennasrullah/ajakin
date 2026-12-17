import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { SignupClient } from "./SignupClient";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "signup");
  if (!snapshot) return { title: "Daftar tidak ditemukan" };
  const title = snapshot.room.title;
  const description = `Ikut kegiatan "${title}".`;
  return { title, description, openGraph: { title, description, type: "website", locale: "id_ID" }, robots: { index: false, follow: false } };
}
export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "signup");
  if (!snapshot) notFound();
  return <SignupClient initial={snapshot} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import type { BillConfig } from "@bareng/core";
import { MODE_COPY } from "@/lib/copy";
import { BillClient } from "./BillClient";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "bill");
  if (!snapshot) return { title: "Patungan tidak ditemukan" };
  const title = snapshot.room.title;
  const description = `${MODE_COPY[(snapshot.room.config as unknown as BillConfig).mode]?.joinButton ?? "Ikut patungan"} "${title}".`;
  return { title, description, openGraph: { title, description, type: "website", locale: "id_ID" }, robots: { index: false, follow: false } };
}
export default async function RoomPage({ params }: Props) {
  const { slug } = await params;
  const snapshot = await getRoomSnapshot(getStore(), slug, "bill");
  if (!snapshot) notFound();
  return <BillClient initial={snapshot} />;
}

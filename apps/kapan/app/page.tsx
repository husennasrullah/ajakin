import type { Metadata } from "next";
import { todayWIB } from "@bareng/core";
import { CreateEventForm } from "./CreateEventForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// "Today" decides which calendar days are pickable, so render per request.
export const dynamic = "force-dynamic";

export default function HomePage() {
  return <CreateEventForm today={todayWIB()} />;
}

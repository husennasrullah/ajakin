import type { Metadata } from "next";
import { CreatePollForm } from "./CreatePollForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return <CreatePollForm />;
}

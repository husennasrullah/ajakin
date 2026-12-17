import type { Metadata } from "next";
import { CreateDrawForm } from "./CreateDrawForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return <CreateDrawForm />;
}

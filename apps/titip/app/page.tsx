import type { Metadata } from "next";
import { CreateListForm } from "./CreateListForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return <CreateListForm />;
}

import type { Metadata } from "next";
import { CreateBillForm } from "./CreateBillForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function HomePage() { return <CreateBillForm />; }

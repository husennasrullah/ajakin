import type { Metadata } from "next";
import { CreateSignupForm } from "./CreateSignupForm";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function HomePage() { return <CreateSignupForm />; }

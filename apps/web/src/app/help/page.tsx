import { HelpPage } from "@/components/HelpPage";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Help & Support" };

export default function HelpPageRoute() {
  return <HelpPage />;
}

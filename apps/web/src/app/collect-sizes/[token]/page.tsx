import type { Metadata } from "next";
import { Navigation } from "@/components/Navigation";
import { SizeCollectionPage } from "@/components/SizeCollectionPage";

export const metadata: Metadata = {
  title: "Enter your kit size — Spized India",
  // Private, per-team links: keep them out of search engines.
  robots: { index: false, follow: false },
};

export default function CollectSizesPage({ params }: { params: { token: string } }) {
  return (
    <>
      <Navigation />
      <SizeCollectionPage token={params.token} />
    </>
  );
}

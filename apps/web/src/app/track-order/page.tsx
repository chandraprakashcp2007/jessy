import { Suspense } from "react";
import { Navigation } from "@/components/Navigation";
import { TrackOrderPage as TrackContent } from "@/components/TrackOrderPage";

export default function TrackOrderPage() {
  return (
    <>
      <Navigation />
      {/* The tracker reads ?order=&email= from the URL. */}
      <Suspense fallback={null}>
        <TrackContent />
      </Suspense>
    </>
  );
}

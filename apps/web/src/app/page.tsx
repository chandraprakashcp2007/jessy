import { Navigation } from "@/components/Navigation";
import { Homepage as HomeContent } from "@/components/Homepage";
import { CinematicIntro } from "@/components/intro/CinematicIntro";

export default function HomePage() {
  return (
    <>
      <Navigation />
      <HomeContent />
      <CinematicIntro />
    </>
  );
}

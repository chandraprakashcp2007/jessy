import { Navigation } from "@/components/Navigation";
import { AccountDashboard } from "@/components/AccountDashboard";

export default function SavedDesignsPage() {
  return (
    <>
      <Navigation />
      <AccountDashboard initialTab="saved-designs" />
    </>
  );
}

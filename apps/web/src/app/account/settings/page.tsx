import { Navigation } from "@/components/Navigation";
import { AccountDashboard } from "@/components/AccountDashboard";

export default function AccountSettingsPage() {
  return (
    <>
      <Navigation />
      <AccountDashboard initialTab="settings" />
    </>
  );
}

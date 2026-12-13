import { Navigation } from "@/components/Navigation";
import { AccountDashboard as AccountContent } from "@/components/AccountDashboard";

// No hard guard here: the dashboard shows the sign-in and registration panel when
// the visitor is signed out, which is the entry point the guard would link to.
export default function AccountPage() {
  return (
    <>
      <Navigation />
      <AccountContent />
    </>
  );
}

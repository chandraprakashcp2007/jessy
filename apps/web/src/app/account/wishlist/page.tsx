import { Navigation } from "@/components/Navigation";
import { AccountDashboard } from "@/components/AccountDashboard";

export default function WishlistPage() {
  return (
    <>
      <Navigation />
      <AccountDashboard initialTab="wishlist" />
    </>
  );
}

import { Navigation } from "@/components/Navigation";
import { AdminDashboard as AdminContent } from "@/components/AdminDashboard";
import { RequireAuth } from "@/components/RequireAuth";

export default function AdminPage() {
  return (
    <>
      <Navigation />
      <RequireAuth adminOnly>
        <AdminContent />
      </RequireAuth>
    </>
  );
}

import { Navigation } from "@/components/Navigation";
import { AiProviderAdmin } from "@/components/admin/AiProviderAdmin";
import { RequireAuth } from "@/components/RequireAuth";

export default function AdminAiPage() {
  return (
    <>
      <Navigation />
      <RequireAuth adminOnly>
        <main className="min-h-screen bg-grey/30 pt-20 pb-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
            <AiProviderAdmin />
          </div>
        </main>
      </RequireAuth>
    </>
  );
}

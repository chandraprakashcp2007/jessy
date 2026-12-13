"use client";

// Client-side access guard.
//
// The storefront keeps the session in localStorage and calls the API with a
// bearer token, so there is no server session to read during render. These
// guards keep signed-out visitors out of account and admin pages and explain
// what to do, instead of showing empty panels. The API still enforces the same
// rules on every protected endpoint; this is only the UI layer.

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button, Card } from "@/lib/ui";

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "SALES_MANAGER",
  "DESIGN_TEAM",
  "PRODUCTION_MANAGER",
  "QUALITY_CONTROL",
  "INVENTORY_MANAGER",
  "CUSTOMER_SUPPORT",
];

export function RequireAuth({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    // Nothing to fetch here; the guard is a pure render decision.
  }, [pathname]);

  if (isLoading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center pt-20">
        <Loader2 size={22} className="animate-spin text-steel" aria-label="Loading" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-md px-4">
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/5 text-navy">
              <Lock size={22} />
            </div>
            <h1 className="mt-3 text-lg font-semibold text-navy">Sign in required</h1>
            <p className="mt-1 text-sm text-steel">
              This page is only available to signed-in accounts.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button asChild variant="primary">
                <Link href="/account">Sign in</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/shop">Back to shop</Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  if (adminOnly && !ADMIN_ROLES.includes(user.role)) {
    return (
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-md px-4">
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Lock size={22} />
            </div>
            <h1 className="mt-3 text-lg font-semibold text-navy">Admin access only</h1>
            <p className="mt-1 text-sm text-steel">
              Your account role ({user.role}) cannot open the admin dashboard.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button asChild variant="secondary">
                <Link href="/account">Go to my account</Link>
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

import Link from "next/link";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/lib/ui";

export default function NotFound() {
  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-light-grey pt-20">
        <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
          <p className="text-5xl font-bold text-navy">404</p>
          <h1 className="mt-3 text-2xl font-bold text-navy">This page has moved on</h1>
          <p className="mt-2 text-balance text-steel">
            The page you followed does not exist. The shop and the design studio are both a click away.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="primary">
              <Link href="/shop">Shop jerseys</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}

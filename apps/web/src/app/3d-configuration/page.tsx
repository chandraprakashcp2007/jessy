import { redirect } from "next/navigation";

/**
 * The old /3d-configuration route hosted a static placeholder configurator.
 * The real 3D studio lives at /design-studio, so old links and bookmarks are
 * forwarded there (carrying a ?product through when one was supplied).
 */
export default function ThreeDConfigurationPage({
  searchParams,
}: {
  searchParams?: { product?: string };
}) {
  const product = searchParams?.product;
  redirect(product ? `/design-studio?product=${encodeURIComponent(product)}` : "/design-studio");
}

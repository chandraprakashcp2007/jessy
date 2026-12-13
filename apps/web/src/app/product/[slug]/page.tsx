import { Navigation } from "@/components/Navigation";
import { ProductPage as ProductContent } from "@/components/ProductPage";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <>
      <Navigation />
      <ProductContent slug={slug} />
    </>
  );
}

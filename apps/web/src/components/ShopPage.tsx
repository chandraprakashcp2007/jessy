"use client";

import { useState, useMemo, Suspense, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronUp,
  Grid3X3,
  List,
  Star,
  Package,
  ShoppingBag,
  Calculator,
} from "lucide-react";
import { Button, Input, Select, Badge, Card, Alert, Skeleton, formatPrice, formatNumber } from "@/lib/ui";
import { fetchProducts, fetchProductPrice, type ApiProduct } from "@/lib/api-client";

// Spized-style catalogue filters (mirrored from spized.com/en).
const SPORT_CATEGORIES = [
  { value: "all", label: "All Sports" },
  { value: "Cricket", label: "Cricket" },
  { value: "Football", label: "Football" },
  { value: "Basketball", label: "Basketball" },
  { value: "Volleyball", label: "Volleyball" },
  { value: "Kabaddi", label: "Kabaddi" },
  { value: "Badminton", label: "Badminton" },
  { value: "Kho Kho", label: "Kho Kho" },
  { value: "Training Wear", label: "Training Wear" },
  { value: "Accessories", label: "Accessories" },
];

const GENDERS = [
  { value: "all", label: "All Genders" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "kids", label: "Kids" },
  { value: "unisex", label: "Unisex" },
];

const PRODUCT_CATEGORIES = [
  { value: "all", label: "All Products" },
  { value: "jersey", label: "Jerseys" },
  { value: "kit", label: "Kit Sets" },
  { value: "shorts", label: "Shorts / Trousers" },
  { value: "tracksuit", label: "Tracksuits" },
  { value: "sweatshirt", label: "Sweatshirts / Jumpers" },
  { value: "headgear", label: "Headgear" },
  { value: "socks", label: "Socks" },
  { value: "accessories", label: "Accessories" },
];

const PRODUCT_VARIANTS = [
  { value: "all", label: "All Variants" },
  { value: "round-collar", label: "Round collar" },
  { value: "v-neck", label: "V-neck" },
  { value: "longsleeve", label: "Long-sleeved" },
  { value: "shorts", label: "Shorts" },
  { value: "hoodies", label: "Hoodies" },
];

const SLEEVE_LENGTHS = [
  { value: "all", label: "All Sleeves" },
  { value: "long-sleeved", label: "Long-sleeved" },
  { value: "short-sleeved", label: "Short-sleeved" },
  { value: "sleeveless", label: "Sleeveless" },
];

const MANUFACTURERS = [
  { value: "all", label: "All Manufacturers" },
  { value: "spized", label: "spized" },
];

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
  { value: "name", label: "Name A–Z" },
];

function PriceRow({ tier }: { tier: ApiProduct["priceTiers"][0] }) {
  return (
    <div className="flex items-center justify-between border-b border-grey/10 pb-1.5 text-xs last:border-0 last:pb-0">
      <span className="text-steel">
        {tier.minQuantity} – {tier.maxQuantity === 9999 ? 100 + "+" : tier.maxQuantity} pcs
      </span>
      <span className="text-navy font-semibold">{formatPrice(tier.unitPrice)}</span>
    </div>
  );
}

export function ShopPageInner() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [gender, setGender] = useState("all");
  const [productCategory, setProductCategory] = useState("all");
  const [variant, setVariant] = useState("all");
  const [sleeve, setSleeve] = useState("all");
  const [manufacturer, setManufacturer] = useState("all");
  const [sort, setSort] = useState("featured");
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [calculating, setCalculating] = useState(false);
  const [priceResult, setPriceResult] = useState<{ quantity: number; unitPrice: number; total: number } | null>(null);

  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [meta, setMeta] = useState<{ total: number; page: number; pageSize: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProducts({
        category: category === "all" ? undefined : category,
        q: query.trim() || undefined,
        sort: sort === "featured" ? undefined : sort,
        page: 1,
        pageSize: 100,
      });
      setProducts(result.data);
      setMeta(result.meta ?? null);
    } catch (err) {
      setError((err as Error).message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [category, query, sort]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const clearFilters = () => {
    setCategory("all");
    setGender("all");
    setProductCategory("all");
    setVariant("all");
    setSleeve("all");
    setManufacturer("all");
    setQuery("");
  };

  const activeFilterCount =
    [category, gender, productCategory, variant, sleeve, manufacturer].filter((v) => v !== "all").length +
    (query.trim() ? 1 : 0);

  // Every active filter applies together (AND); previously only the first one counted.
  const filtered: ApiProduct[] = useMemo(() => {
    let items = products ?? [];
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.manufacturer.toLowerCase().includes(q) ||
          p.colours.some((c) => c.name.toLowerCase().includes(q))
      );
    }
    if (gender !== "all") {
      items = items.filter((p) => p.version.toLowerCase().includes(gender));
    }
    if (productCategory !== "all") {
      items = items.filter((p) => p.name.toLowerCase().includes(productCategory) || p.category.toLowerCase().includes(productCategory.toLowerCase()));
    }
    if (variant !== "all") {
      items = items.filter((p) => p.construction.toLowerCase().includes(variant) || p.name.toLowerCase().includes(variant));
    }
    if (sleeve !== "all") {
      items = items.filter((p) => p.construction.toLowerCase().includes(sleeve) || p.name.toLowerCase().includes(sleeve));
    }
    if (manufacturer !== "all") {
      items = items.filter((p) => p.manufacturer === manufacturer);
    }
    return items;
  }, [products, query, gender, productCategory, variant, sleeve, manufacturer]);

  const handlePriceCalculate = async (quantity: number) => {
    if (!products[0]) return;
    setCalculating(true);
    setPriceResult(null);
    try {
      const result = await fetchProductPrice(products[0].id, quantity);
      setPriceResult({ quantity: result.quantity, unitPrice: result.unitPrice, total: result.total });
    } catch {
      // Price calculation is optional; silenty fail in demo mode.
      setPriceResult(null);
    } finally {
      setCalculating(false);
    }
  };

  return (
    <main className="min-h-screen bg-ink-900 pb-20 pt-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="mt-6 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-volt">Catalogue</p>
            <h1 className="display-lg mt-3 text-white">Shop</h1>
            <p className="mt-2 text-[13px] text-white/45">
              {loading ? "Loading" : `${(filtered ?? []).length} product${((filtered ?? []).length) !== 1 ? "s" : ""}`}
              {category !== "all" ? ` in ${category}` : ""}
              {meta ? ` · ${formatNumber(meta.total)} in catalogue` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
              className="gap-2"
            >
              <SlidersHorizontal size={16} />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="lime" className="ml-1">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
            <div className="flex rounded-xl border border-grey/60 overflow-hidden">
              <button
                onClick={() => setView("grid")}
                className={`p-2 ${view === "grid" ? "bg-navy text-white" : "bg-white text-charcoal hover:bg-grey"}`}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => setView("list")}
                className={`p-2 ${view === "list" ? "bg-navy text-white" : "bg-white text-charcoal hover:bg-grey"}`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <Alert variant="error" title="Could not load products">
              {error}
            </Alert>
          </div>
        )}

        <div className="mt-6 flex flex-col lg:flex-row gap-6">
          {/* Filters sidebar (sticky on desktop) */}
          {(showFilters || view === "list") && (
            <aside className="lg:w-64 shrink-0">
              <div className="lg:sticky lg:top-24 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-navy">Filters</h2>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-navy hover:text-lime transition-colors underline"
                    >
                      Reset all
                    </button>
                  )}
                </div>

                {/* Search */}
                <div>
                  <Input
                    placeholder="Search products, colours, sports..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    leftIcon={<Search size={16} />}
                  />
                </div>

                {/* Spized filter groups */}
                <Select
                  label="Sport"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={SPORT_CATEGORIES}
                />
                <Select
                  label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  options={GENDERS}
                />
                <Select
                  label="Product category"
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  options={PRODUCT_CATEGORIES}
                />
                <Select
                  label="Product variant"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  options={PRODUCT_VARIANTS}
                />
                <Select
                  label="Sleeve length"
                  value={sleeve}
                  onChange={(e) => setSleeve(e.target.value)}
                  options={SLEEVE_LENGTHS}
                />
                <Select
                  label="Manufacturer"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  options={MANUFACTURERS}
                />

                {/* Show prices for / Calculate (Spized pattern) */}
                <div className="border-t border-grey/20 pt-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy mb-3">
                    <Calculator size={12} />
                    Show prices for
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={9999}
                      value={priceResult?.quantity ?? 1}
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        setCalculating(false);
                        setPriceResult((r) => (r ? { ...r, quantity: Math.max(1, n) } : null));
                      }}
                      className="w-20"
                      disabled={calculating}
                    />
                    <Button
                      variant="navy"
                      size="sm"
                      onClick={() => {
                        const qty = priceResult?.quantity ?? 1;
                        handlePriceCalculate(qty);
                      }}
                      isLoading={calculating}
                      disabled={loading || !products.length}
                    >
                      Calculate
                    </Button>
                  </div>
                  {priceResult && products[0] && (
                    <div className="mt-3 rounded-lg border border-navy/20 bg-navy/5 p-3 text-xs">
                      <p className="font-semibold text-navy">{products[0].name}</p>
                      <div className="mt-2 space-y-1 text-charcoal">
                        <div className="flex items-center justify-between">
                          <span className="text-steel">Unit price</span>
                          <span className="font-semibold">{formatPrice(priceResult.unitPrice)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-steel">Quantity</span>
                          <span className="font-semibold">{priceResult.quantity}</span>
                        </div>
                        <div className="flex items-center justify-between text-base pt-1 border-t border-grey/20">
                          <span className="font-semibold text-navy">Total</span>
                          <span className="font-bold text-navy">{formatPrice(priceResult.total)}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-steel">Prices are quantity-based. Final price is confirmed after the graphics team checks your design.</p>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          )}

          {/* Desktop filters inline beside the grid */}
          <div className="hidden lg:flex lg:flex-col gap-4 lg:w-64 shrink-0">
            <Input
              placeholder="Search products, colours, sports..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              leftIcon={<Search size={16} />}
            />
            <Select
              label="Sport"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={SPORT_CATEGORIES}
            />
            <Select
              label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              options={GENDERS}
            />
            <Select
              label="Product category"
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
              options={PRODUCT_CATEGORIES}
            />
            <Select
              label="Product variant"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              options={PRODUCT_VARIANTS}
            />
            <Select
              label="Sleeve length"
              value={sleeve}
              onChange={(e) => setSleeve(e.target.value)}
              options={SLEEVE_LENGTHS}
            />
            <Select
              label="Manufacturer"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              options={MANUFACTURERS}
            />

            <div className="border-t border-grey/20 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy mb-3">
                <Calculator size={12} />
                Show prices for
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={9999}
                  value={priceResult?.quantity ?? 1}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setCalculating(false);
                    setPriceResult((r) => (r ? { ...r, quantity: Math.max(1, n) } : null));
                  }}
                  className="w-20"
                  disabled={calculating}
                />
                <Button
                  variant="navy"
                  size="sm"
                  onClick={() => {
                    const qty = priceResult?.quantity ?? 1;
                    handlePriceCalculate(qty);
                  }}
                  isLoading={calculating}
                  disabled={loading || (products?.length === 0)}
                >
                  Calculate
                </Button>
              </div>
              {priceResult && products[0] && (
                <div className="mt-3 rounded-lg border border-navy/20 bg-navy/5 p-3 text-xs">
                  <p className="font-semibold text-navy">{products[0].name}</p>
                  <div className="mt-2 space-y-1 text-charcoal">
                    <div className="flex items-center justify-between">
                      <span className="text-steel">Unit price</span>
                      <span className="font-semibold">{formatPrice(priceResult.unitPrice)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-steel">Quantity</span>
                      <span className="font-semibold">{priceResult.quantity}</span>
                    </div>
                    <div className="flex items-center justify-between text-base pt-1 border-t border-grey/20">
                      <span className="font-semibold text-navy">Total</span>
                      <span className="font-bold text-navy">{formatPrice(priceResult.total)}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-steel">Prices are quantity-based. Final price is confirmed after the graphics team checks your design.</p>
                </div>
              )}
            </div>
          </div>

          {/* Product grid / list */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="aspect-[4/5]" />
                    <div className="p-4 space-y-3">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : (filtered ?? []).length === 0 ? (
              <div className="py-16 text-center">
                <Package size={40} className="mx-auto text-navy/30" />
                <p className="mt-3 text-lg font-semibold text-navy">No products found</p>
                <p className="mt-1 text-sm text-steel">Try adjusting your search or filters.</p>
                <Button variant="secondary" className="mt-4" onClick={clearFilters}>
                  Clear filters
                </Button>
              </div>
            ) : (
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-steel">
                    Sorted by {SORT_OPTIONS.find((o) => o.value === sort)?.label}
                  </p>
                  <Select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    options={SORT_OPTIONS}
                    className="w-40"
                  />
                </div>

                {view === "grid" ? (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {(filtered ?? []).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {(filtered ?? []).map((product) => (
                      <ProductListItem key={product.id} product={product} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function ProductCard({ product }: { product: ApiProduct }) {
  const bestPrice = product.priceTiers.length
    ? product.priceTiers[product.priceTiers.length - 1].unitPrice
    : product.basePrice;

  return (
    <Link href={`/product/${product.slug}`}>
      <Card hover className="overflow-hidden group">
        <div className="relative aspect-[4/5] overflow-hidden bg-grey/10">
          <img
            src={product.images.find((i) => i.isPrimary)?.url ?? product.images[0]?.url ?? ""}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {product.badges.map((b) => (
            <Badge key={b} variant="outline" className="absolute top-3 left-3 text-[10px]">
              {b}
            </Badge>
          ))}
          {product.isBestSeller && !product.badges.includes("Bestseller") && (
            <Badge variant="lime" className="absolute top-3 left-3 text-[10px]">
              Bestseller
            </Badge>
          )}
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-steel uppercase tracking-wider">{product.category}</p>
          <h3 className="mt-0.5 font-semibold text-navy text-sm leading-snug line-clamp-2">{product.name}</h3>
          <p className="mt-1 text-xs text-steel line-clamp-2">
            {product.manufacturer} · {product.version} · {product.fit} fit · {product.fabric}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="price text-base">{formatPrice(product.basePrice)}</span>
              {product.priceTiers.length > 1 && (
                <span className="text-xs text-navy/60 line-through">{formatPrice(bestPrice)}</span>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-steel">
              <Star size={12} fill="currentColor" className="text-amber-400" />
              <span>{product.rating}</span>
              <span className="text-steel/50">({formatNumber(product.reviewCount)})</span>
            </div>
          </div>
          <div className="mt-3 flex gap-1">
            {product.isCustomisable ? (
              <Button fullWidth variant="secondary" size="sm" className="px-3">
                <ShoppingBag size={14} />
                Customise
              </Button>
            ) : (
              <Button fullWidth variant="primary" size="sm">
                View Product
              </Button>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}

function ProductListItem({ product }: { product: ApiProduct }) {
  return (
    <Link href={`/product/${product.slug}`}>
      <Card hover className="overflow-hidden group flex gap-4">
        <div className="relative w-28 shrink-0 aspect-[4/5] overflow-hidden bg-grey/10">
          <img
            src={product.images.find((i) => i.isPrimary)?.url ?? product.images[0]?.url ?? ""}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {product.badges.map((b) => (
            <Badge key={b} variant="outline" className="absolute top-2 left-2 text-[10px]">
              {b}
            </Badge>
          ))}
        </div>
        <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
          <div>
            <p className="text-xs font-medium text-steel uppercase tracking-wider">{product.category}</p>
            <h3 className="mt-0.5 font-semibold text-navy text-base">{product.name}</h3>
            <p className="mt-1 text-sm text-steel line-clamp-2">
              {product.manufacturer} · {product.version} · {product.fit} fit · {product.fabric} · {product.construction}
            </p>
            <p className="mt-2 text-sm text-steel line-clamp-2">
              {product.features.slice(0, 3).map((f) => f).join(" · ")}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="price text-lg">{formatPrice(product.basePrice)}</span>
              {product.priceTiers.length > 1 && (
                <span className="text-xs text-navy/60 line-through">
                  {formatPrice(product.priceTiers[product.priceTiers.length - 1].unitPrice)}
                </span>
              )}
              <div className="flex items-center gap-1 text-xs text-steel">
                <Star size={12} fill="currentColor" className="text-amber-400" />
                <span>{product.rating}</span>
                <span className="text-steel/50">({formatNumber(product.reviewCount)})</span>
              </div>
            </div>
            {product.isCustomisable ? (
              <Button variant="secondary" size="sm" className="gap-1.5">
                <ShoppingBag size={14} />
                Customise
              </Button>
            ) : (
              <Button variant="primary" size="sm">
                View Product
              </Button>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}

function ShopPageLoading() {
  return (
    <main className="min-h-screen bg-ink-900 pb-16 pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-navy border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    </main>
  );
}

export function ShopPage() {
  return (
    <Suspense fallback={<ShopPageLoading />}>
      <ShopPageInner />
    </Suspense>
  );
}

export { ShopPageLoading };


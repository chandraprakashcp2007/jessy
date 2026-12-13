"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  Heart,
  ShoppingBag,
  Plus,
  Minus,
  Eye,
  AlertCircle,
  Package,
  ChevronRight,
  Check,
  Shield,
  Truck,
  RotateCcw,
} from "lucide-react";
import { Button, Input, Badge, Card, Alert, Skeleton, formatPrice, formatNumber } from "@/lib/ui";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { fetchProductBySlug, addCartItem, validatePinCode, fetchProductPrice, fetchSampleEligibility, type ApiProduct } from "@/lib/api-client";
import { garmentIdForProductSlug } from "@/lib/studio/config";

function sizeChartFor(product: ApiProduct) {
  return product.sizeChart && product.sizeChart.length > 0
    ? product.sizeChart
    : [
        { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
        { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
        { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
        { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
        { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
        { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
      ];
}

function sizeInfoFor(product: ApiProduct, size: string) {
  // Mirror the seed size data until the backend returns variant size charts.
  const fallback: Record<string, { chest: string; waist: string; length: string }> = {
    XS: { chest: "34", waist: "28", length: "24" },
    S: { chest: "36", waist: "30", length: "25" },
    M: { chest: "38", waist: "32", length: "26" },
    L: { chest: "40", waist: "34", length: "27" },
    XL: { chest: "42", waist: "36", length: "28" },
    XXL: { chest: "44", waist: "38", length: "29" },
  };
  return fallback[size];
}

export function ProductPage({ slug }: { slug: string }) {
  const router = useRouter();
  const { token } = useAuth();
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedColour, setSelectedColour] = useState<{ name: string; hex: string } | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [wishlist, setWishlist] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [pincode, setPincode] = useState("");
  const [pincodeChecked, setPincodeChecked] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [priceResult, setPriceResult] = useState<{ quantity: number; unitPrice: number; total: number } | null>(null);
  const [calculating, setCalculating] = useState(false);
  const tokenRef = useRef<string | null>(token);
  useEffect(() => {
    tokenRef.current = token;
  });
  const [sizeChart, setSizeChart] = useState<{ size: string; chestCm: number; waistCm: number; lengthCm: number; shoulderCm?: number }[]>([]);
  const [sample, setSample] = useState<{ eligible: boolean; message?: string } | null>(null);

      // Load product from the backend; fall back to a sensible empty state.
    useEffect(() => {
      let cancelled = false;
      setLoading(true);
      setProduct(null);
      setCartError(null);
      setSizeChart([]);
      setCalculating(false);
      setPriceResult(null);
      setSample(null);

      fetchProductBySlug(slug)
        .then((p) => {
          if (!cancelled) {
            if (p) {
              setProduct(p);
              setSelectedColour(p.colours[0] ?? null);
              setSelectedSize(p.sizes[0] ?? null);
              setSizeChart(sizeChartFor(p));
              setCalculating(false);
              if (p.priceTiers.length > 1) {
                setPriceResult({ quantity: 1, unitPrice: p.basePrice, total: p.basePrice });
              }
            } else {
              setCartError("Product not found.");
            }
            setLoading(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setCartError((err as Error).message || "Could not load product.");
            setLoading(false);
          }
        });

      return () => { cancelled = true; };
    }, [slug]);

  const isValidPincode = pincode.length === 6 && /^\d{6}$/.test(pincode);

  const handleCheckPincode = async () => {
    if (!isValidPincode) {
      setPincodeMessage("Please enter a valid 6-digit PIN code.");
      return;
    }
    setPincodeChecked(false);
    setPincodeMessage(null);
    try {
      const result = await validatePinCode(pincode);
      setPincodeMessage(result.message ?? (result.valid ? `We deliver to ${pincode}.` : `Standard delivery unavailable for ${pincode}.`));
    } catch (err) {
      setPincodeMessage((err as Error).message || "Could not validate PIN code.");
    }
  };

  const handleAddToCart = async () => {
    const currentToken = tokenRef.current;
    if (!product || !currentToken) {
      setCartError(currentToken ? "Select a colour and size before adding to cart." : "Sign in to add items to your cart.");
      return;
    }
    if (!selectedColour || !selectedSize) {
      setCartError("Select a colour and size before adding to cart.");
      return;
    }
    setAddingToCart(true);
    setCartError(null);
    try {
      await addCartItem(currentToken, {
        productId: product.id,
        productSlug: product.slug,
        name: product.name,
        colour: selectedColour.name,
        size: selectedSize,
        quantity,
        unitPrice: product.basePrice,
      });
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 3000);
      router.push("/cart");
    } catch (err) {
      setCartError((err as Error).message || "Could not add item to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleQuantityChange = async (nextQty: number) => {
    const qty = Math.max(1, nextQty);
    setQuantity(qty);
    setCalculating(true);
    setPriceResult(null);
    if (!product) {
      setCalculating(false);
      return;
    }
    try {
      const result = await fetchProductPrice(product.id, qty);
      setPriceResult({ quantity: result.quantity, unitPrice: result.unitPrice, total: result.total });
    } catch {
      setPriceResult(null);
    } finally {
      setCalculating(false);
    }
  };

  const handleAddToWishlist = () => {
    setWishlist((v) => !v);
  };

  if (loading) {
    return (
      <main className="pt-20 pb-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-10">
            <Skeleton className="aspect-[4/5] rounded-2xl" />
            <div className="space-y-4">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-10 w-48" />
              <Skeleton className="h-12 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="pt-20 pb-16 bg-white">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-24 text-center">
          <Alert variant="error" title={cartError ?? "Product not available"}>
            {cartError ?? "This product is not available right now."}
          </Alert>
          <Link href="/shop" className="mt-6 inline-block">
            <Button variant="primary">Back to Shop</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="mt-6 flex items-center gap-2 text-sm text-steel">
          <Link href="/" className="hover:text-navy transition-colors">Home</Link>
          <ChevronRight size={14} />
          <Link href="/shop" className="hover:text-navy transition-colors">Shop</Link>
          <ChevronRight size={14} />
          <ChevronRight size={14} />
          <span className="text-charcoal font-medium">{product.name}</span>
        </nav>

        <div className="mt-4 grid lg:grid-cols-2 gap-10">
          {/* Gallery */}
          <div>
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-grey/10">
              <Image
                src={product.images[selectedImage ?? 0]?.url ?? ""}
                alt={product.images[selectedImage ?? 0]?.alt ?? product.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative h-20 w-20 shrink-0 rounded-xl overflow-hidden border-2 transition-colors ${
                    selectedImage === i ? "border-navy" : "border-transparent hover:border-navy/40"
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge variant="lime" className="mb-2">{product.category}</Badge>
                <h1 className="text-2xl lg:text-3xl font-bold text-navy leading-tight">
                  {product.name}
                </h1>
                <div className="mt-2 flex items-center gap-2 text-sm text-steel">
                  <Star size={14} fill="currentColor" className="text-amber-400" />
                  <span className="font-medium text-charcoal">{product.rating}</span>
                  <span className="text-steel/50">·</span>
                  <span>{formatNumber(product.reviewCount)} reviews</span>
                </div>
                <p className="mt-1 text-sm text-steel">
                  {product.shortDescription}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={wishlist ? "navy" : "secondary"}
                  size="sm"
                  onClick={handleAddToWishlist}
                  className="gap-1.5"
                >
                  <Heart size={16} fill={wishlist ? "currentColor" : "none"} />
                  {wishlist ? "Wishlisted" : "Wishlist"}
                </Button>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 flex-wrap">
              <span className="price text-3xl font-bold text-navy">
                {formatPrice(product.basePrice)}
              </span>
              {product.priceTiers.length > 1 && (
                <span className="text-sm text-navy/60 line-through">
                  {formatPrice(product.priceTiers[product.priceTiers.length - 1].unitPrice)}
                </span>
              )}
              {product.badges.map((b) => (
                <Badge key={b} variant="outline" className="mt-1">{b}</Badge>
              ))}
              {product.requiresTailoring && (
                <Badge variant="outline" className="mt-1">Tailoring required</Badge>
              )}
            </div>
            {product.priceTiers.length > 1 && (
              <div className="mt-4 rounded-xl border border-grey/40 bg-grey/5 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-navy">Volume prices</h4>
                  <span className="text-xs text-steel">Prices are quantity-based. Final price confirmed after the graphics team checks your design.</span>
                </div>
                <div className="space-y-1 text-sm">
                  {product.priceTiers.map((tier) => (
                    <div key={tier.minQuantity} className="flex items-center justify-between border-b border-grey/10 pb-1.5 last:border-0 last:pb-0">
                      <span className="text-steel">
                        {tier.minQuantity} – {tier.maxQuantity === 9999 ? 100 + "+" : tier.maxQuantity} pcs
                      </span>
                      <span className="font-semibold text-navy">{formatPrice(tier.unitPrice)}</span>
                    </div>
                  ))}
                </div>
                {priceResult ? (
                  <div className="mt-3 flex items-center justify-between pt-3 border-t border-grey/20">
                    <span className="text-sm text-steel">Your quantity: {priceResult.quantity}</span>
                    <span className="text-lg font-bold text-navy">{formatPrice(priceResult.total)}</span>
                  </div>
                ) : null}
              </div>
            )}

            {/* Colour selector */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-navy mb-2">
                Colour: {selectedColour?.name ?? "—"}
              </h3>
              <div className="flex gap-2 flex-wrap">
                {product.colours.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedColour(c)}
                    className={`h-9 w-9 rounded-full border-2 transition-all ${
                      selectedColour?.name === c.name
                        ? "border-navy scale-110 ring-2 ring-navy/30"
                        : "border-grey/60 hover:border-navy"
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                  />
                ))}
              </div>
              {product.colours.length > 1 && (
                <p className="mt-1 text-xs text-steel">
                  All colours in this style.
                </p>
              )}
            </div>

            {/* Size selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy">Size: {selectedSize ?? "—"}</h3>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="text-sm text-navy hover:text-lime transition-colors underline"
                >
                  Size Guide
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 sm:grid-cols-6 gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`rounded-xl border text-sm font-medium py-2.5 transition-all ${
                      selectedSize === s
                        ? "border-navy bg-navy text-white"
                        : "border-grey/60 bg-white text-charcoal hover:border-navy"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {selectedSize && sizeInfoFor(product, selectedSize) && (
                <div className="mt-2 flex gap-4 text-xs text-steel border-t border-grey/20 pt-2">
                  <span>Chest: {sizeInfoFor(product, selectedSize).chest}&quot;</span>
                  <span>Waist: {sizeInfoFor(product, selectedSize).waist}&quot;</span>
                  <span>Length: {sizeInfoFor(product, selectedSize).length}&quot;</span>
                </div>
              )}
            </div>

            {/* Quantity + volume price */}
            {product.priceTiers.length > 1 && (
              <div className="mt-6">
                <div className="flex items-center gap-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleQuantityChange(quantity - 1)}
                    className="w-10"
                    disabled={calculating}
                  >
                    <Minus size={16} />
                  </Button>
                  <Input
                    type="number"
                    min={1}
                    max={9999}
                    value={priceResult?.quantity ?? quantity}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      setCalculating(false);
                      handleQuantityChange(isNaN(n) ? quantity : n);
                    }}
                    className="w-20 text-center text-lg font-semibold text-charcoal"
                    disabled={calculating}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleQuantityChange(quantity + 1)}
                    className="w-10"
                    disabled={calculating}
                  >
                    <Plus size={16} />
                  </Button>
                </div>
                {calculating && (
                  <p className="mt-2 text-xs text-steel">Calculating price…</p>
                )}
              </div>
            )}
            {product.priceTiers.length <= 1 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-navy mb-2">Quantity</h3>
                <div className="flex items-center gap-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10"
                  >
                    <Minus size={16} />
                  </Button>
                  <div className="w-12 text-center text-lg font-semibold text-charcoal">
                    {quantity}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="w-10"
                  >
                    <Plus size={16} />
                  </Button>
                </div>
              </div>
            )}

            {/* PIN code check */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-navy mb-2">Delivery Check</h3>
              <p className="text-xs text-steel mb-2">
                Enter your 6-digit PIN code to check delivery availability.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="560001"
                  value={pincode}
                  onChange={(e) => {
                    setPincode(e.target.value);
                    setPincodeChecked(false);
                    setPincodeMessage(null);
                  }}
                  maxLength={6}
                  className="w-28"
                  inputMode="numeric"
                />
                <Button variant="navy" size="sm" onClick={handleCheckPincode} className="gap-1.5">
                  <Eye size={14} />
                  Check
                </Button>
              </div>
              {pincodeChecked && pincodeMessage && (
                <div className="mt-2">
                  <Alert
                    variant={pincodeMessage.toLowerCase().includes("unavailable") ? "warning" : "success"}
                    title={pincodeMessage.toLowerCase().includes("unavailable") ? "Delivery unavailable" : "Delivery available"}
                  >
                    {pincodeMessage}
                  </Alert>
                </div>
              )}
            </div>

            {/* Stock status */}
            <div className="mt-4 flex items-center gap-2 text-sm text-charcoal">
              {product.stockStatus === "IN_STOCK" ? (
                <>
                  <Check size={14} style={{ color: "#38A169" }} />
                  In stock. Ready to ship.
                </>
              ) : (
                <>
                  <AlertCircle size={14} className="text-red-500" />
                  Out of stock.
                </>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleAddToCart}
                isLoading={addingToCart}
                leftIcon={<ShoppingBag size={18} />}
                disabled={product.stockStatus !== "IN_STOCK"}
              >
                {addedToCart ? "Added to Cart" : "Add to Cart"}
                {!addedToCart && product.basePrice > 0 && ` ${formatPrice(product.basePrice)}`}
              </Button>
              {product.isCustomisable ? (
                <Link
                  href={`/design-studio?product=${garmentIdForProductSlug(product.slug, product.category, product.name)}&source=${encodeURIComponent(product.slug)}`}
                >
                  <Button variant="navy" size="lg" fullWidth className="gap-2">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                    </svg>
                    Customise 3D Jersey
                  </Button>
                </Link>
              ) : null}
              <Button variant="secondary" size="lg" fullWidth className="gap-2">
                <Package size={18} />
                Bulk Order Enquiry
              </Button>
              {cartError && (
                <Alert variant="error" title="Cart error">
                  {cartError}
                </Alert>
              )}
            </div>

            {/* Features */}
            <div className="mt-8 border-t border-grey/20 pt-6">
              <h3 className="text-sm font-semibold text-navy mb-4">Why you&apos;ll love it</h3>
              <ul className="grid sm:grid-cols-2 gap-3">
                {product.description.split(". ").slice(0, 5).map((frag) => (
                  <li key={frag} className="flex items-start gap-2 text-sm text-charcoal/80">
                    <Check size={14} className="mt-0.5 shrink-0" style={{ color: "#C8F000" }} />
                    {frag.trim()}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Product info tabs */}
        <div className="mt-12 border-t border-grey/20 pt-8">
          <div className="flex gap-6 border-b border-grey/20 text-sm">
            {["Description", "Fabric & Care", "Specifications"].map((tab, i) => (
              <button
                key={tab}
                className={`pb-3 font-semibold border-b-2 transition-colors ${
                  i === 0 ? "border-navy text-navy" : "border-transparent text-steel hover:text-navy"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="mt-6 prose prose-sm text-charcoal max-w-none">
            <p className="text-balance">{product.description}</p>
            <div className="mt-6 grid sm:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold text-navy mb-2">Fabric</h4>
                <p className="text-sm text-steel">
                  {product.isCustomisable ? "Lightweight performance fabric with moisture-wicking finish." : "Standard garment fabric."}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-navy mb-2">Care</h4>
                <p className="text-sm text-steel">Machine wash cold, tumble dry low. Do not bleach.</p>
              </div>
            </div>
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-navy mb-2">Shipping & Returns</h4>
              <ul className="space-y-2 text-sm text-steel">
                <li className="flex items-start gap-2">
                  <Truck size={14} className="mt-0.5 shrink-0 text-navy" />
                  Delivery within India. Delivery timeline depends on your location and order type.
                </li>
                <li className="flex items-start gap-2">
                  <RotateCcw size={14} className="mt-0.5 shrink-0 text-navy" />
                  Returns accepted as per our returns policy. Customised items may be subject to different terms.
                </li>
                <li className="flex items-start gap-2">
                  <Shield size={14} className="mt-0.5 shrink-0 text-navy" />
                  GST and applicable taxes will be applied at checkout where relevant.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Size guide modal (centimetres) */}
        {sizeGuideOpen && (
          <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-navy">Size table (cm)</h3>
              <p className="mt-1 text-sm text-steel">
                Measurements in centimetres. For the best fit, measure a garment that already fits well. Some products, particularly fitted styles, can run smaller than everyday clothes — request a sample if you are unsure.
              </p>
              {sizeChart.length === 0 ? (
                <p className="mt-4 text-sm text-steel">No size chart for this product.</p>
              ) : (
                <table className="mt-4 w-full text-sm text-left text-charcoal">
                  <thead>
                    <tr className="border-b border-grey/20 text-navy font-semibold">
                      <th className="py-2">Size</th>
                      {sizeChart[0].shoulderCm ? <th className="py-2">Shoulder (cm)</th> : null}
                      <th className="py-2">Chest (cm)</th>
                      <th className="py-2">Waist (cm)</th>
                      <th className="py-2">Length (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sizeChart.map((row) => (
                      <tr key={row.size} className="border-b border-grey/10">
                        <td className="py-2 font-medium">{row.size}</td>
                        {row.shoulderCm ? (
                          <td className="py-2">{row.shoulderCm}</td>
                        ) : null}
                        <td className="py-2">{row.chestCm || "—"}</td>
                        <td className="py-2">{row.waistCm || "—"}</td>
                        <td className="py-2">{row.lengthCm || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <Button variant="secondary" fullWidth className="mt-6" onClick={() => setSizeGuideOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}

        {/* Sample info */}
        {product.sampleEligible && (
          <div className="mt-8 border-t border-grey/20 pt-6">
            <div className="flex items-start gap-3">
              <Package size={18} className="mt-0.5 shrink-0 text-navy" />
              <div>
                <h3 className="text-sm font-semibold text-navy">Request a sample</h3>
                <p className="mt-1 text-sm text-steel">
                  A sample reflects the base product. Designs are confirmed after the graphics team checks your artwork. Customised items may follow different terms.
                </p>
                <Button variant="secondary" size="sm" className="mt-3 gap-1.5">
                  <Eye size={14} />
                  Request sample
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

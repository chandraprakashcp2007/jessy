"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Heart,
  Eye,
  Tag,
  AlertCircle,
  Check,
  ChevronLeft,
  Package,
} from "lucide-react";
import { Button, Input, Badge, Card, Alert, EmptyState, Skeleton, formatPrice, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  applyCartCoupon,
} from "@/lib/api-client";
import type { ApiCart, ApiCartItem } from "@/lib/api-client";

const FABRIC_LABELS: Record<string, string> = {
  polyester: "Polyester",
  "micro-polyester": "Micro polyester",
  mesh: "Mesh",
  "dry-fit": "Dry-fit",
  sublimation: "Sublimation",
};

/** Renders the customisation snapshot stored on a designed cart line. */
function CustomisationSummary({ data }: { data?: Record<string, unknown> }) {
  if (!data) return null;
  const fabric = typeof data.fabric === "string" ? data.fabric : null;
  const pattern = typeof data.pattern === "string" ? data.pattern : null;
  const colours = (data.colours ?? {}) as Record<string, string>;
  const texts = Array.isArray(data.texts)
    ? (data.texts as Array<{ value?: string; kind?: string; placement?: string }>).filter((t) => (t.value ?? "").trim())
    : [];
  const logos = Array.isArray(data.logos) ? (data.logos as Array<{ label?: string; placement?: string }>) : [];

  return (
    <div className="mt-2 rounded-lg border border-grey/30 bg-grey/5 px-2.5 py-2 text-[11px] text-charcoal">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {fabric && <span>Fabric: {FABRIC_LABELS[fabric] ?? fabric}</span>}
        {pattern && <span className="capitalize">Pattern: {pattern}</span>}
        {colours.primary && (
          <span className="flex items-center gap-1">
            Primary
            <span className="inline-block h-3 w-3 rounded-full border border-grey/40" style={{ backgroundColor: colours.primary }} />
          </span>
        )}
        {colours.secondary && (
          <span className="flex items-center gap-1">
            Accent
            <span className="inline-block h-3 w-3 rounded-full border border-grey/40" style={{ backgroundColor: colours.secondary }} />
          </span>
        )}
      </div>
      {logos.length > 0 && (
        <p className="mt-1 text-steel">
          {logos.length} uploaded image{logos.length > 1 ? "s" : ""}
          {logos[0]?.label ? ` (${logos[0].label})` : ""}
        </p>
      )}
      {texts.length > 0 && (
        <p className="mt-0.5 text-steel">
          {texts.map((t) => t.value).join(" · ")}
        </p>
      )}
    </div>
  );
}

/**
 * Shows the customised design preview when one exists, then the catalogue image
 * of the exact product on the line. A random placeholder is never used.
 */
function CartItemImage({ item }: { item: ApiCartItem }) {
  const designPreview = typeof item.designData?.previewUrl === "string" ? (item.designData.previewUrl as string) : null;
  const [src, setSrc] = useState<string | null>(designPreview || item.imageUrl || null);
  const [stage, setStage] = useState<"design" | "product" | "none">(
    designPreview ? "design" : item.imageUrl ? "product" : "none"
  );

  const handleError = () => {
    if (stage === "design" && item.imageUrl) {
      setSrc(item.imageUrl);
      setStage("product");
      return;
    }
    setSrc(null);
    setStage("none");
  };

  return (
    <div className="relative w-24 shrink-0 aspect-[4/5] rounded-xl overflow-hidden bg-grey/10">
      {src ? (
        <img
          src={src}
          alt={`${item.name}${item.colour ? ` — ${item.colour}` : ""}`}
          className="w-full h-full object-cover"
          onError={handleError}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-steel">
          <Package size={24} aria-hidden />
          <span className="sr-only">No product image available</span>
        </div>
      )}
      {item.colour && (
        <Badge variant="outline" className="absolute top-2 left-2 text-[10px] bg-white/90">
          {item.colour}
        </Badge>
      )}
      {stage === "design" && (
        <span className="absolute bottom-1 left-1 rounded bg-navy/80 px-1.5 py-0.5 text-[9px] font-medium text-white">
          Your design
        </span>
      )}
    </div>
  );
}

export function CartPage() {
  const router = useRouter();
  const { token } = useAuth();
  const [cart, setCart] = useState<ApiCart | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load cart from the backend once the user is authenticated.
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchCart(token)
      .then((c) => {
        if (!cancelled) {
          setCart(c);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError((err as Error).message || "Could not load cart.");
          setCart({ data: [], summary: { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 } });
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [token]);

  const items = cart?.data ?? [];
  const summary = cart?.summary ?? { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };

  const refreshCart = useCallback(
    (nextCart: ApiCart) => {
      setCart(nextCart);
      setCouponApplied(false);
      setCouponError(null);
    },
    []
  );

  const shipping = summary.itemsAmount > 1999 ? 0 : 99;
  const tax = 0; // GST configured in env before production

  const updateQuantity = async (item: ApiCartItem, delta: number) => {
    if (!token) return;
    const next = Math.max(1, item.quantity + delta);
    setActionLoading(true);
    setCouponApplied(false);
    try {
      const updated = delta >= 0
        ? await updateCartItem(token, item.id, next)
        : await removeCartItem(token, item.id);
      refreshCart(updated);
    } catch (err) {
      setError((err as Error).message || "Could not update cart.");
    } finally {
      setActionLoading(false);
    }
  };

  const removeItem = async (itemId: string) => {
    if (!token) return;
    setActionLoading(true);
    try {
      const updated = await removeCartItem(token, itemId);
      refreshCart(updated);
    } catch (err) {
      setError((err as Error).message || "Could not remove item.");
    } finally {
      setActionLoading(false);
    }
  };

  const applyCoupon = async () => {
    if (!token || !coupon.trim()) {
      setCouponError("Enter a coupon code.");
      return;
    }
    setActionLoading(true);
    setCouponError(null);
    try {
      const result = await applyCartCoupon(token, coupon.trim());
      if (result.success) {
        setCouponCode(result.code ?? coupon.trim().toUpperCase());
        setCouponApplied(true);
        // Recalculate display totals with the discount the backend may return.
        const discountPercent = result.discountPercent ?? 10;
        const discount = Math.round(summary.itemsAmount * (discountPercent / 100));
        setCart((prev) =>
          prev
            ? {
                ...prev,
                summary: {
                  ...prev.summary,
                  discount,
                  total: prev.summary.itemsAmount - discount + prev.summary.shipping + prev.summary.tax,
                },
              }
            : null
        );
      } else {
        setCouponError(result.message ?? "Invalid or expired coupon code.");
        setCouponApplied(false);
      }
    } catch (err) {
      setCouponError((err as Error).message || "Could not apply coupon.");
      setCouponApplied(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckout = () => {
    if (!token) {
      setError("Sign in to continue to checkout.");
      return;
    }
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    setError(null);
    // Address and payment are collected on the checkout page before the order is created.
    router.push("/checkout");
  };

  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const itemTotal = summary.itemsAmount;
  const discountAmount = summary.discount;
  const total = summary.total;

  if (loading) {
    return (
      <main className="pt-20 pb-16 bg-white min-h-screen">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {[1, 2].map((i) => (
                <Card key={i} className="p-4">
                  <div className="flex gap-4">
                    <Skeleton className="w-24 h-40 rounded-xl" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-3/4 mb-2" />
                      <Skeleton className="h-3 w-1/2 mb-3" />
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-8 rounded" />
                        <Skeleton className="h-8 w-8 rounded" />
                        <Skeleton className="h-8 w-8 rounded" />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="p-5">
              <Skeleton className="h-5 w-24 mb-4" />
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="pt-20 pb-16 bg-white min-h-screen">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-24 text-center">
          <p className="eyebrow text-volt">Cart</p>
          <h1 className="display-lg mt-3 text-white">Your cart</h1>
          <p className="mx-auto mt-3 mb-6 max-w-md text-[13px] text-white/45">
            Saved lines, custom designs and quantity pricing live in your account.
          </p>
          <Alert variant="warning" title="Sign in to view your cart">
            Your cart is tied to your account. Sign in with the demo account to continue.
          </Alert>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/account">
              <Button variant="primary" leftIcon={<ShoppingBag size={16} />}>Go to Account</Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mt-6 flex items-center gap-3">
          <Link href="/shop" className="flex items-center gap-1 text-sm text-steel hover:text-navy transition-colors">
            <ChevronLeft size={16} />
            Continue shopping
          </Link>
          {error && (
            <Alert variant="error" className="ml-auto" title="Error">
              {error}
            </Alert>
          )}
        </div>

        <h1 className="mt-2 text-3xl font-bold text-navy">Your Cart</h1>
        <p className="mt-1 text-steel">{itemCount} item{itemCount !== 1 ? "s" : ""}</p>

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={40} />}
            title="Your cart is empty"
            description="Add sportswear, design a custom jersey, or request a bulk quotation to get started."
            action={
              <Link href="/shop">
                <Button variant="primary" leftIcon={<ShoppingCart size={16} />}>Shop Now</Button>
              </Link>
            }
            className="py-16"
          />
        ) : (
          <div className="mt-6 grid lg:grid-cols-3 gap-8">
            {/* Cart items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <Card key={item.id} className="p-4">
                  <div className="flex gap-4">
                    {item.slug ? (
                      <Link href={`/product/${item.slug}`} aria-label={`View ${item.name}`}>
                        <CartItemImage item={item} />
                      </Link>
                    ) : (
                      <CartItemImage item={item} />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={item.slug ? `/product/${item.slug}` : "/shop"}
                            className="font-semibold text-navy text-sm hover:text-lime transition-colors"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-steel">
                            {item.colour} · {item.size}
                            {item.designId ? " · Custom design" : ""}
                          </p>
                          <CustomisationSummary data={item.designData} />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="price text-base font-semibold text-navy">
                            {formatPrice((item.lineTotal ?? item.unitPrice * item.quantity))}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => updateQuantity(item, -1)}
                            disabled={actionLoading}
                            className="rounded-lg border border-grey/60 p-1 hover:border-navy transition-colors disabled:opacity-50"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-charcoal">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item, 1)}
                            disabled={actionLoading}
                            className="rounded-lg border border-grey/60 p-1 hover:border-navy transition-colors disabled:opacity-50"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            className="btn-ghost rounded-lg p-1.5 text-xs gap-1"
                            onClick={() => {/* wishlist toggle in production */}}
                          >
                            <Heart size={14} />
                          </button>
                          <button
                            className="btn-ghost rounded-lg p-1.5 text-xs gap-1"
                            onClick={() => {/* quick view in production */}}
                          >
                            <Eye size={14} />
                          </button>
                          {item.designId && (
                            <Link
                              href={`/design-studio?design=${encodeURIComponent(item.designId!)}`}
                              className="btn-ghost rounded-lg p-1.5 text-xs gap-1"
                            >
                              <Package size={14} />
                              Edit
                            </Link>
                          )}
                          <button
                            className="btn-ghost rounded-lg p-1.5 text-xs text-red-500 gap-1 hover:text-red-600"
                            onClick={() => removeItem(item.id)}
                            disabled={actionLoading}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Order summary */}
            <div className="lg:col-span-1">
              <Card className="p-5 lg:sticky lg:top-24">
                <h2 className="text-base font-semibold text-navy mb-4">Order Summary</h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-charcoal">
                    <span>Items ({itemCount})</span>
                    <span>{formatPrice(itemTotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount ({couponCode ?? "PROMO"})</span>
                      <span>-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-charcoal">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? "Free over ₹1,999" : formatPrice(shipping)}</span>
                  </div>
                  {tax > 0 && (
                    <div className="flex justify-between text-charcoal">
                      <span>GST</span>
                      <span>{formatPrice(tax)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-grey/20 pt-4 flex justify-between text-lg font-bold text-navy">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>

                {/* Coupon */}
                <div className="mt-4 pt-4 border-t border-grey/20">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        placeholder="Coupon code"
                        value={coupon}
                        onChange={(e) => { setCoupon(e.target.value); setCouponError(null); }}
                        leftIcon={<Tag size={14} />}
                        className="pl-9"
                      />
                    </div>
                    <Button
                      variant="secondary"
                      onClick={applyCoupon}
                      disabled={!coupon.trim() || actionLoading}
                    >
                      Apply
                    </Button>
                  </div>
                  {(couponError || couponApplied) && (
                    <p
                      className={`mt-1.5 text-xs flex items-center gap-1 ${
                        couponError ? "text-red-600" : "text-green-700"
                      }`}
                    >
                      {couponError ? (
                        <>
                          <AlertCircle size={12} />
                          {couponError}
                        </>
                      ) : (
                        <>
                          <Check size={12} />
                          Coupon applied. {couponCode && "10% off."}
                        </>
                      )}
                    </p>
                  )}
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleCheckout}
                  leftIcon={<ShoppingBag size={16} />}
                  className="mt-5"
                  isLoading={actionLoading}
                >
                  Proceed to Checkout
                </Button>
                <p className="mt-2 text-center text-xs text-steel">
                  Secure checkout with UPI, card, and net banking.
                </p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

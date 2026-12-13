"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  ShoppingBag,
  Truck,
  Save,
  Heart,
  MapPin,
  Package,
  LifeBuoy,
  Settings,
  LogOut,
  Eye,
  EyeOff,
  Plus,
  Check,
  Clock,
  AlertCircle,
  Download,
  Trash2,
  Loader2,
} from "lucide-react";
import { Button, Badge, Card, Alert, Input, Select, EmptyState, Skeleton, formatPrice, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import { useLocale } from "@/lib/locale-context";
import {
  fetchOrders,
  listDesigns,
  deleteDesign,
  type ApiOrder,
  type ApiOrderStatus,
  type ApiSavedDesign,
} from "@/lib/api-client";

type TabKey =
  | "overview"
  | "orders"
  | "tracking"
  | "saved-designs"
  | "wishlist"
  | "addresses"
  | "support"
  | "settings"
  | "size-profiles";

const TABS: Array<{ key: TabKey; labelKey: string; icon: typeof User }> = [
  { key: "overview", labelKey: "account.overview", icon: User },
  { key: "orders", labelKey: "account.orders", icon: ShoppingBag },
  { key: "tracking", labelKey: "account.tracking", icon: Truck },
  { key: "saved-designs", labelKey: "account.savedDesigns", icon: Save },
  { key: "wishlist", labelKey: "action.wishlist", icon: Heart },
  { key: "addresses", labelKey: "account.addresses", icon: MapPin },
  { key: "support", labelKey: "account.support", icon: LifeBuoy },
  { key: "settings", labelKey: "account.settings", icon: Settings },
  { key: "size-profiles", labelKey: "account.sizeProfile", icon: Package },
];

const STATUS_LABEL: Record<ApiOrderStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  DESIGN_VALIDATION: "Design validation",
  DESIGN_APPROVED: "Design approved",
  PRODUCTION_STARTED: "In production",
  QUALITY_CHECK: "Quality check",
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const STAGES: Array<{ key: ApiOrderStatus; label: string }> = [
  { key: "PAID", label: "Order placed" },
  { key: "DESIGN_VALIDATION", label: "Design validation" },
  { key: "PRODUCTION_STARTED", label: "Production" },
  { key: "DISPATCHED", label: "Dispatched" },
  { key: "DELIVERED", label: "Delivered" },
];

const SIZE_FIELDS = [
  { key: "chest", label: "Chest (inches)" },
  { key: "waist", label: "Waist (inches)" },
  { key: "height", label: "Height (cm)" },
  { key: "shoe", label: "Shoe size" },
  { key: "sleeve", label: "Sleeve length (inches)" },
] as const;

interface Address {
  id: string;
  name: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
}

/** Small localStorage-backed form state, so saved profile data survives a reload. */
function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* ignore malformed stored data */
    }
  }, [key]);
  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable: keep the in-memory value */
      }
    },
    [key]
  );
  return [value, save] as const;
}

function formatDay(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;
  return new Date(then).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function AccountDashboard({ initialTab = "overview" }: { initialTab?: TabKey }) {
  const router = useRouter();
  const { user, token, signIn, signUp, signOut } = useAuth();
  const { t } = useLocale();

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [designs, setDesigns] = useState<ApiSavedDesign[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [busyDesignId, setBusyDesignId] = useState<string | null>(null);

  const [signInOpen, setSignInOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "register">("signin");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signInLoading, setSignInLoading] = useState(false);

  const [profile, setProfile] = useStoredState("spized.profile", {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [sizes, setSizes] = useStoredState("spized.sizes", {
    shirt: "M",
    chest: "",
    waist: "",
    height: "",
    shoe: "",
    sleeve: "",
  });
  const [addresses, setAddresses] = useStoredState<Address[]>("spized.addresses", []);
  const [notice, setNotice] = useState<string | null>(null);

  // Seed the profile form from the signed-in account once, without clobbering saved edits.
  const seededProfile = useRef(false);
  useEffect(() => {
    if (seededProfile.current || !user?.email) return;
    seededProfile.current = true;
    const parts = (user.displayName || "").split(" ");
    setProfile({
      firstName: parts[0] || "",
      lastName: parts.slice(1).join(" "),
      email: user.email,
      phone: profile.phone,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  const loadData = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setDesigns([]);
      return;
    }
    setDataLoading(true);
    setDataError(null);
    const [ordersResult, designsResult] = await Promise.allSettled([
      fetchOrders(token),
      listDesigns(token),
    ]);
    if (ordersResult.status === "fulfilled") setOrders(ordersResult.value.data ?? []);
    if (designsResult.status === "fulfilled") setDesigns(designsResult.value ?? []);
    if (ordersResult.status === "rejected" && designsResult.status === "rejected") {
      setDataError("We could not load your account data. Please try again.");
    }
    setDataLoading(false);
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openTab = (tab: TabKey) => {
    setActiveTab(tab);
    setDataError(null);
  };

  const handleAuth = async () => {
    setSignInError(null);
    const email = signInEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSignInError("Enter a valid email address.");
      return;
    }
    if (authMode === "register") {
      if (!firstName.trim() || !lastName.trim()) {
        setSignInError("Enter your first and last name.");
        return;
      }
      if (signInPassword.length < 8) {
        setSignInError("Password must be at least 8 characters.");
        return;
      }
    } else if (!signInPassword) {
      setSignInError("Enter your password.");
      return;
    }

    setSignInLoading(true);
    try {
      if (authMode === "register") {
        await signUp({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email,
          password: signInPassword,
        });
      } else {
        await signIn(email, signInPassword);
      }
      setSignInOpen(false);
      setSignInEmail("");
      setSignInPassword("");
      setFirstName("");
      setLastName("");
    } catch (err) {
      setSignInError((err as Error).message || "Sign in failed.");
    } finally {
      setSignInLoading(false);
    }
  };

  const removeDesign = async (design: ApiSavedDesign) => {
    if (!token) return;
    setBusyDesignId(design.id);
    try {
      await deleteDesign(token, design.id);
      setDesigns((prev) => prev.filter((entry) => entry.id !== design.id));
      setNotice(`Deleted “${design.name}”.`);
    } catch (err) {
      setDataError((err as Error).message || "Could not delete that design.");
    } finally {
      setBusyDesignId(null);
    }
  };

  const stageIndex = (status: ApiOrderStatus) => {
    if (status === "CANCELLED" || status === "REFUNDED" || status === "PENDING") return -1;
    if (status === "DELIVERED") return STAGES.length - 1;
    if (status === "DISPATCHED") return 3;
    if (status === "PACKED" || status === "QUALITY_CHECK" || status === "PRODUCTION_STARTED") return 2;
    if (status === "DESIGN_APPROVED" || status === "DESIGN_VALIDATION") return 1;
    return 0;
  };

  const overviewStats = useMemo(
    () => [
      { label: "Orders", value: token ? (dataLoading ? "…" : orders.length) : "—", icon: ShoppingBag, tab: "orders" as TabKey },
      { label: "Saved designs", value: token ? (dataLoading ? "…" : designs.length) : "—", icon: Save, tab: "saved-designs" as TabKey },
      { label: "Wishlist", value: 0, icon: Heart, tab: "wishlist" as TabKey },
      { label: "Addresses", value: addresses.length, icon: MapPin, tab: "addresses" as TabKey },
    ],
    [orders.length, designs.length, addresses.length, dataLoading, token]
  );

  const signInPrompt = (
    <Card className="p-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lime/20 text-navy">
        <User size={22} />
      </div>
      <h2 className="mt-3 text-lg font-semibold text-navy">{t("account.signInRequired")}</h2>
      <p className="mt-1 text-sm text-steel">
        {t("account.signInHint")}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <Button
          variant="primary"
          onClick={() => {
            setAuthMode("signin");
            setSignInOpen(true);
          }}
        >
          {t("action.signIn")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setAuthMode("register");
            setSignInOpen(true);
          }}
        >
          {t("account.createAccount")}
        </Button>
      </div>
    </Card>
  );

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-navy">{t("account.title")}</h1>
            <p className="mt-1 truncate text-steel">
              {user ? `${t("account.welcome")}, ${user.displayName}` : t("account.signInHint")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Button asChild variant="navy" size="sm" leftIcon={<Plus size={14} />}>
                  <Link href="/design-studio">{t("account.newDesign")}</Link>
                </Button>
                <button
                  onClick={() => {
                    signOut();
                    router.push("/");
                  }}
                  className="btn-ghost rounded-xl p-2 text-sm text-charcoal transition-colors hover:text-red-600"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setAuthMode("signin");
                  setSignInOpen(true);
                }}
              >
                {t("action.signIn")}
              </Button>
            )}
          </div>
        </div>

        {notice && (
          <Alert variant="success" className="mt-4">
            {notice}
          </Alert>
        )}
        {dataError && (
          <Alert variant="error" className="mt-4">
            {dataError}
          </Alert>
        )}

        {/* Tabs scroll horizontally on small screens instead of overflowing. */}
        <div className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-5 border-b border-grey/20">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => openTab(tab.key)}
                  aria-current={activeTab === tab.key ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition-colors",
                    activeTab === tab.key
                      ? "border-navy text-navy"
                      : "border-transparent text-steel hover:text-navy"
                  )}
                >
                  <Icon size={14} />
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          {activeTab === "overview" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {overviewStats.map((stat) => (
                <Card key={stat.label} hover className="p-4 text-center">
                  <button onClick={() => openTab(stat.tab)} className="w-full">
                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-navy/5 text-navy">
                      <stat.icon size={20} />
                    </div>
                    <p className="text-2xl font-bold text-navy">{stat.value}</p>
                    <p className="text-xs text-steel">{stat.label}</p>
                  </button>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-navy">{t("account.myOrders")}</h2>
                <Button asChild variant="secondary" size="sm" leftIcon={<ShoppingBag size={14} />}>
                  <Link href="/shop">Shop again</Link>
                </Button>
              </div>
              {!token ? (
                signInPrompt
              ) : dataLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : orders.length === 0 ? (
                <EmptyState
                  icon={<Package size={36} />}
                  title="No orders yet"
                  description="Orders you place from the cart or the design studio appear here with their production status."
                  action={
                    <Button asChild variant="primary">
                      <Link href="/shop">Start shopping</Link>
                    </Button>
                  }
                />
              ) : (
                orders.map((order) => (
                  <Card key={order.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-medium text-navy">{order.orderNumber}</p>
                        <p className="text-xs text-steel">
                          {order.createdAt ? formatDay(order.createdAt) : ""} · {order.items.length} item
                          {order.items.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{STATUS_LABEL[order.status]}</Badge>
                        <span className="text-sm font-semibold text-navy">{formatPrice(order.totalAmount)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/orders/${order.id}`}>Order details</Link>
                      </Button>
                      <Button asChild variant="ghost" size="sm" leftIcon={<Truck size={14} />}>
                        <Link href="/track-order">Track</Link>
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === "tracking" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">Order tracking</h2>
              {!token ? (
                signInPrompt
              ) : dataLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : orders.length === 0 ? (
                <EmptyState
                  icon={<Truck size={36} />}
                  title="Nothing in transit"
                  description="Once an order is placed, its journey from design validation to delivery shows up here."
                  action={
                    <Button asChild variant="secondary">
                      <Link href="/track-order">Track by order number</Link>
                    </Button>
                  }
                />
              ) : (
                orders.map((order) => {
                  const current = stageIndex(order.status);
                  return (
                    <Card key={order.id} className="p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-sm font-medium text-navy">{order.orderNumber}</span>
                        <Badge variant="outline">{STATUS_LABEL[order.status]}</Badge>
                      </div>
                      <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        {STAGES.map((stage, index) => {
                          const done = current >= index && current >= 0;
                          return (
                            <li key={stage.key} className="flex items-center gap-1.5 text-xs">
                              {done ? (
                                <Check size={13} className="text-green-600" />
                              ) : (
                                <Clock size={13} className="text-steel/50" />
                              )}
                              <span className={done ? "font-medium text-navy" : "text-steel"}>{stage.label}</span>
                            </li>
                          );
                        })}
                      </ol>
                      <Link
                        href={`/orders/${order.id}`}
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-navy transition-colors hover:text-lime"
                      >
                        <Truck size={14} /> Full tracking
                      </Link>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "saved-designs" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-navy">{t("account.savedDesignsTitle")}</h2>
                <Button asChild variant="primary" size="sm" leftIcon={<Plus size={14} />}>
                  <Link href="/design-studio">{t("account.newDesign")}</Link>
                </Button>
              </div>
              {!token ? (
                signInPrompt
              ) : dataLoading ? (
                <Skeleton className="h-28 w-full" />
              ) : designs.length === 0 ? (
                <EmptyState
                  icon={<Save size={36} />}
                  title="No saved designs yet"
                  description="Design a jersey in the studio and save it to reopen, edit or order later."
                  action={
                    <Button asChild variant="primary">
                      <Link href="/design-studio">Open the studio</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {designs.map((design) => (
                    <Card key={design.id} hover className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-navy">{design.name}</h3>
                          <p className="text-xs text-steel">Updated {formatDay(design.updatedAt)}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button asChild variant="ghost" size="sm" className="p-1.5" aria-label="Open design">
                            <Link href={`/design-studio?design=${encodeURIComponent(design.id)}`}>
                              <Eye size={14} />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1.5 text-red-600"
                            onClick={() => removeDesign(design)}
                            disabled={busyDesignId === design.id}
                            aria-label="Delete design"
                          >
                            {busyDesignId === design.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/design-studio?design=${encodeURIComponent(design.id)}`}>Edit</Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm" leftIcon={<Download size={14} />}>
                          <Link href={`/design-studio?design=${encodeURIComponent(design.id)}`}>Export</Link>
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "wishlist" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">{t("account.wishlistTitle")}</h2>
              <EmptyState
                icon={<Heart size={36} />}
                title="Your wishlist is empty"
                description="Save jerseys you like and they will wait for you here."
                action={
                  <Button asChild variant="primary">
                    <Link href="/shop">Browse the shop</Link>
                  </Button>
                }
              />
            </div>
          )}

          {activeTab === "addresses" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-navy">{t("account.addressesTitle")}</h2>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Plus size={14} />}
                  onClick={() => {
                    const next: Address = {
                      id: `addr_${Date.now()}`,
                      name: profile.firstName ? `${profile.firstName} ${profile.lastName}`.trim() : "New address",
                      line1: "",
                      city: "",
                      state: "",
                      pincode: "",
                      phone: profile.phone,
                    };
                    setAddresses([...addresses, next]);
                    setNotice("Address added — fill in the details.");
                  }}
                >
                  Add address
                </Button>
              </div>

              {addresses.length === 0 ? (
                <EmptyState
                  icon={<MapPin size={36} />}
                  title="No saved addresses"
                  description="Add a delivery address to keep your details handy for next time."
                  action={
                    <Button asChild variant="secondary">
                      <Link href="/checkout">Use checkout instead</Link>
                    </Button>
                  }
                />
              ) : (
                addresses.map((entry, index) => {
                  const update = (patch: Partial<Address>) => {
                    const next = [...addresses];
                    next[index] = { ...entry, ...patch };
                    setAddresses(next);
                  };
                  return (
                    <Card key={entry.id} className="p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label="Full name" value={entry.name} onChange={(event) => update({ name: event.target.value })} />
                        <Input label="Phone" value={entry.phone} onChange={(event) => update({ phone: event.target.value })} />
                        <div className="sm:col-span-2">
                          <Input label="Address" value={entry.line1} onChange={(event) => update({ line1: event.target.value })} />
                        </div>
                        <Input label="City" value={entry.city} onChange={(event) => update({ city: event.target.value })} />
                        <Input label="State" value={entry.state} onChange={(event) => update({ state: event.target.value })} />
                        <Input
                          label="PIN code"
                          value={entry.pincode}
                          maxLength={6}
                          onChange={(event) => update({ pincode: event.target.value.replace(/\D/g, "").slice(0, 6) })}
                        />
                      </div>
                      <div className="mt-3 flex justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          leftIcon={<Trash2 size={14} />}
                          onClick={() => {
                            setAddresses(addresses.filter((item) => item.id !== entry.id));
                            setNotice("Address removed.");
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "support" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">Support</h2>
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="text-amber" />
                  <span className="text-sm font-medium text-navy">Talk to a human</span>
                </div>
                <p className="mt-1 text-xs text-steel">
                  Include your order number so we can pull up the details. Replies usually arrive within one
                  working day.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild variant="primary" size="sm" leftIcon={<LifeBuoy size={14} />}>
                    <a
                      href={`mailto:support@spized.in?subject=${encodeURIComponent(
                        user ? `Support request — ${user.email}` : "Support request"
                      )}`}
                    >
                      Email support
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/contact">Contact form</Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/faq">Read the FAQ</Link>
                  </Button>
                </div>
              </Card>
              {orders.length > 0 && (
                <Card className="p-4">
                  <p className="text-sm font-medium text-navy">Recent order to reference</p>
                  <p className="mt-1 font-mono text-xs text-steel">{orders[0].orderNumber}</p>
                </Card>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">{t("account.settingsTitle")}</h2>
              <Card className="space-y-4 p-4">
                <h3 className="text-sm font-semibold text-navy">Profile</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="First name"
                    value={profile.firstName}
                    onChange={(event) => setProfile({ ...profile, firstName: event.target.value })}
                  />
                  <Input
                    label="Last name"
                    value={profile.lastName}
                    onChange={(event) => setProfile({ ...profile, lastName: event.target.value })}
                  />
                </div>
                <Input
                  label="Email"
                  type="email"
                  value={profile.email || user?.email || ""}
                  onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                />
                <Input
                  label="Phone"
                  value={profile.phone}
                  onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                  placeholder="+91 98765 43210"
                />
                <Button variant="primary" size="sm" onClick={() => setNotice("Profile saved on this device.")}>
                  {t("account.saveProfile")}
                </Button>
                <p className="text-xs text-steel">Profile details are kept in this browser for the demo storefront.</p>
              </Card>

              <Card className="space-y-3 p-4">
                <h3 className="text-sm font-semibold text-navy">Session</h3>
                {user ? (
                  <p className="text-xs text-steel">
                    Signed in as <span className="font-medium text-charcoal">{user.email}</span> ({user.role}).
                  </p>
                ) : (
                  <p className="text-xs text-steel">You are signed out.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/orders">All orders</Link>
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<LogOut size={14} />}
                    onClick={() => {
                      signOut();
                      router.push("/");
                    }}
                  >
                    Sign out
                  </Button>
                </div>
              </Card>
            </div>
          )}

          {activeTab === "size-profiles" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-navy">{t("account.sizeProfileTitle")}</h2>
              <Card className="space-y-3 p-4">
                <p className="text-sm text-steel">
                  Save your sizes so checkout is faster and team orders are easier.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Shirt size"
                    value={sizes.shirt}
                    onChange={(event) => setSizes({ ...sizes, shirt: event.target.value })}
                    options={["XS", "S", "M", "L", "XL", "XXL"].map((size) => ({ value: size, label: size }))}
                  />
                  {SIZE_FIELDS.map((field) => (
                    <Input
                      key={field.key}
                      label={field.label}
                      value={sizes[field.key]}
                      onChange={(event) => setSizes({ ...sizes, [field.key]: event.target.value })}
                    />
                  ))}
                </div>
                <Button variant="primary" size="sm" onClick={() => setNotice("Size profile saved on this device.")}>
                  {t("account.saveSizes")}
                </Button>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-steel">
                  Not sure about sizing?{" "}
                  <Link href="/size-guide" className="font-medium text-navy underline hover:text-lime">
                    Check the size guide
                  </Link>
                  .
                </p>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Sign-in modal */}
      {signInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy">
                {authMode === "register" ? t("account.createAccount") : t("action.signIn")}
              </h3>
              <button
                onClick={() => {
                  setSignInOpen(false);
                  setSignInError(null);
                }}
                className="rounded-full p-1 transition-colors hover:bg-grey"
                aria-label="Close"
              >
                <EyeOff size={20} className="text-steel" />
              </button>
            </div>
            <p className="mb-4 text-sm text-steel">
              {authMode === "register" ? t("account.createHint") : t("account.signInHint")}
            </p>
            <div className="space-y-3">
              {authMode === "register" && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label={t("account.firstName")}
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value);
                      setSignInError(null);
                    }}
                    autoComplete="given-name"
                  />
                  <Input
                    label={t("account.lastName")}
                    value={lastName}
                    onChange={(event) => {
                      setLastName(event.target.value);
                      setSignInError(null);
                    }}
                    autoComplete="family-name"
                  />
                </div>
              )}
              <Input
                label={t("account.email")}
                type="email"
                value={signInEmail}
                onChange={(event) => {
                  setSignInEmail(event.target.value);
                  setSignInError(null);
                }}
                placeholder="you@example.com"
                autoComplete="email"
              />
              <Input
                label={t("account.password")}
                type={showPassword ? "text" : "password"}
                value={signInPassword}
                onChange={(event) => {
                  setSignInPassword(event.target.value);
                  setSignInError(null);
                }}
                placeholder={authMode === "register" ? "At least 8 characters" : "••••••••"}
                autoComplete={authMode === "register" ? "new-password" : "current-password"}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="rounded p-1 transition-colors hover:bg-grey"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
              {signInError && (
                <p className="text-xs text-red-600" role="alert">
                  {signInError}
                </p>
              )}
              <Button variant="primary" fullWidth onClick={handleAuth} isLoading={signInLoading}>
                {authMode === "register" ? t("account.createAccount") : t("action.signIn")}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode((mode) => (mode === "register" ? "signin" : "register"));
                  setSignInError(null);
                }}
                className="w-full text-center text-xs font-medium text-navy underline"
              >
                {authMode === "register" ? t("account.haveAccount") : t("account.createAccount")}
              </button>
              <p className="text-center text-[11px] leading-relaxed text-steel">
                Test accounts (development): customer vijay@sportsclub.in / customer123 · admin
                admin@spized.in / admin123
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

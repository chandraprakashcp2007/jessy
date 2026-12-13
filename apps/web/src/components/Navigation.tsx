"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  User,
  Heart,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Settings,
  LayoutDashboard,
  Globe,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Mic,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { cn } from "@/lib/ui";
import { useLocale } from "@/lib/locale-context";
import { useAuth } from "@/lib/auth-context";
import { fetchCart, fetchProducts, type ApiProduct } from "@/lib/api-client";
import { SpizedLogo } from "./SpizedLogo";

const NAV_LINKS = [
  { href: "/shop", labelKey: "nav.shop" },
  { href: "/design-studio", labelKey: "nav.designStudio" },
  { href: "/for-teams", labelKey: "nav.forTeams" },
  { href: "/for-organisations", labelKey: "nav.forOrganisations" },
];

const SHOP_MENU = [
  { label: "Cricket", href: "/shop?category=cricket" },
  { label: "Football", href: "/shop?category=football" },
  { label: "Basketball", href: "/shop?category=basketball" },
  { label: "Volleyball", href: "/shop?category=volleyball" },
  { label: "Kabaddi", href: "/shop?category=kabaddi" },
  { label: "Badminton", href: "/shop?category=badminton" },
  { label: "Kho Kho", href: "/shop?category=kho-kho" },
  { label: "Training wear", href: "/shop?category=training-wear" },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t, languages } = useLocale();
  const { user, token, signOut } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ApiProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [listening, setListening] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const recognitionRef = useRef<any>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const shopRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (shopRef.current && !shopRef.current.contains(e.target as Node)) setShopOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setShopOpen(false);
    setAccountOpen(false);
    setLangOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!token) {
      setCartCount(0);
      return;
    }
    let cancelled = false;
    fetchCart(token)
      .then((cart) => {
        if (!cancelled) setCartCount(cart.data.reduce((sum, item) => sum + item.quantity, 0));
      })
      .catch(() => {
        if (!cancelled) setCartCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [token, pathname]);

  // Instant search: debounce the query and ask the existing products endpoint.
  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const handle = window.setTimeout(() => {
      fetchProducts({ q: trimmed, pageSize: 6 })
        .then((page) => setResults(page.data ?? []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 220);
    return () => window.clearTimeout(handle);
  }, [query, searchOpen]);

  useEffect(() => {
    if (searchOpen) window.setTimeout(() => searchInputRef.current?.focus(), 40);
  }, [searchOpen]);

  const startVoiceSearch = () => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) setQuery(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const submitSearch = () => {
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    setSearchOpen(false);
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href.split("?")[0]));
  const isHome = pathname === "/";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || mobileOpen || !isHome
          ? "border-b border-white/10 bg-ink-900/90 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl"
          : "border-b border-white/[0.06] bg-gradient-to-b from-ink-900/80 to-transparent"
      )}
    >
      <nav className="shell">
        <div
          className={cn(
            "flex items-center justify-between gap-3 transition-all duration-300",
            scrolled ? "h-16" : "h-[72px]"
          )}
        >
          <Link href="/" className="flex shrink-0 items-center gap-2.5 text-white" aria-label="Spized India home">
            <SpizedLogo
              markClassName="h-7 w-7 text-white"
              wordmarkClassName="text-[19px] text-white"
              suffix="India"
            />
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-1 lg:flex">
            <div className="relative" ref={shopRef}>
              <button
                onClick={() => setShopOpen((v) => !v)}
                aria-expanded={shopOpen}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                  isActive("/shop") ? "text-volt" : "text-white/70 hover:text-white"
                )}
              >
                {t("nav.shop")}
                <ChevronDown size={13} className={cn("transition-transform", shopOpen && "rotate-180")} />
              </button>
              {shopOpen && (
                <div className="absolute left-0 top-full mt-3 w-[440px] overflow-hidden rounded-2xl border border-white/10 bg-ink-800/95 p-3 shadow-lift backdrop-blur-xl">
                  <div className="grid grid-cols-2 gap-1">
                    {SHOP_MENU.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        {item.label}
                        <ArrowUpRight size={14} className="text-white/20 transition group-hover:text-volt" />
                      </Link>
                    ))}
                  </div>
                  <Link
                    href="/shop"
                    className="mt-2 flex items-center justify-between rounded-xl bg-volt px-4 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-ink"
                  >
                    View all products <ArrowUpRight size={15} />
                  </Link>
                </div>
              )}
            </div>
            {NAV_LINKS.filter((l) => l.href !== "/shop").map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                  isActive(link.href) ? "text-volt" : "text-white/70 hover:text-white"
                )}
              >
                {t(link.labelKey)}
              </Link>
            ))}
            <Link
              href="/ai-design"
              className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-volt/30 bg-volt/[0.06] px-3.5 py-1.5 text-[12px] font-semibold text-volt transition hover:border-volt/60 hover:bg-volt/10"
            >
              <Sparkles size={13} /> {t("nav.aiDesign")}
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              onClick={() => {
                setQuery("");
                setSearchOpen(true);
              }}
              className="rounded-full p-2.5 text-white/70 transition hover:bg-white/10 hover:text-white"
              aria-label={t("action.search")}
            >
              <Search size={18} />
            </button>

            <Link
              href="/voice-assistant"
              className="hidden rounded-full p-2.5 text-white/70 transition hover:bg-white/10 hover:text-white xl:inline-flex"
              aria-label={t("nav.voice")}
              title={t("nav.voice")}
            >
              <Mic size={18} />
            </Link>

            <Link
              href="/account/wishlist"
              className="hidden rounded-full p-2.5 text-white/70 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              aria-label={t("action.wishlist")}
            >
              <Heart size={18} />
            </Link>

            {/* Language */}
            <div className="relative hidden sm:block" ref={langRef}>
              <button
                onClick={() => {
                  setLangOpen((v) => !v);
                  setAccountOpen(false);
                }}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-2 text-white/70 transition hover:bg-white/10 hover:text-white",
                  langOpen && "bg-white/10 text-white"
                )}
                aria-label={t("action.language")}
              >
                <Globe size={17} />
                <ChevronDown size={12} />
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-3 w-40 overflow-hidden rounded-xl border border-white/10 bg-ink-800/95 py-1.5 shadow-lift backdrop-blur-xl">
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLocale(l.code as typeof locale);
                        setLangOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] transition-colors hover:bg-white/[0.06]",
                        locale === l.code ? "text-volt" : "text-white/70"
                      )}
                    >
                      {l.name}
                      {locale === l.code && <Check size={13} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Account */}
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setLangOpen(false);
                }}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-2 text-white/70 transition hover:bg-white/10 hover:text-white",
                  accountOpen && "bg-white/10 text-white"
                )}
                aria-label={t("action.account")}
              >
                <User size={18} />
                <span className="hidden max-w-[90px] truncate text-[13px] font-medium lg:inline">
                  {user ? user.displayName.split(" ")[0] : t("action.account")}
                </span>
                <ChevronDown size={12} className="hidden lg:block" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-2xl border border-white/10 bg-ink-800/95 shadow-lift backdrop-blur-xl">
                  <div className="border-b border-white/10 px-4 py-3">
                    {user ? (
                      <>
                        <p className="truncate text-[13px] font-semibold text-white">{user.displayName}</p>
                        <p className="truncate text-[11px] text-white/50">{user.email}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13px] font-semibold text-white">{t("account.welcome")}</p>
                        <p className="text-[11px] text-white/50">{t("account.signInPrompt")}</p>
                      </>
                    )}
                  </div>
                  <div className="py-1.5">
                    {[
                      { href: "/account", icon: LayoutDashboard, label: t("account.dashboard") },
                      { href: "/orders", icon: ShoppingBag, label: t("account.orders") },
                      { href: "/account/wishlist", icon: Heart, label: t("action.wishlist") },
                      { href: "/account/saved-designs", icon: Sparkles, label: t("account.savedDesigns") },
                    ].map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <item.icon size={15} />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                  <div className="border-t border-white/10 py-1.5">
                    <Link
                      href="/account/settings"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      <Settings size={15} /> {t("account.settings")}
                    </Link>
                    <button
                      onClick={() => {
                        signOut();
                        setAccountOpen(false);
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13px] text-red-400 transition-colors hover:bg-red-500/10"
                    >
                      <LogOut size={15} /> {t("action.signOut")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/cart"
              className={cn(
                "relative rounded-full p-2.5 text-white/70 transition hover:bg-white/10 hover:text-white",
                cartCount > 0 && "text-white"
              )}
              aria-label={`${t("action.cart")}${cartCount ? ` (${cartCount})` : ""}`}
            >
              <ShoppingCart size={19} />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-volt px-1 text-[10px] font-bold text-ink">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>

            <Link href="/design-studio" className="ml-1.5 hidden xl:inline-flex btn-volt !px-5 !py-2.5 !text-[11px]">
              {t("nav.startDesigning")}
            </Link>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-full p-2.5 text-white transition hover:bg-white/10 lg:hidden"
              aria-label={t("nav.menu")}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile panel */}
      {mobileOpen && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/10 bg-ink-900/97 backdrop-blur-xl lg:hidden">
          <div className="shell py-6">
            <div className="grid gap-1">
              {[{ href: "/", labelKey: "nav.home" }, ...NAV_LINKS, { href: "/ai-design", labelKey: "nav.aiDesign" }, { href: "/voice-assistant", labelKey: "nav.voice" }].map(
                (link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "flex items-center justify-between border-b border-white/[0.06] py-3.5 font-display text-2xl font-bold uppercase tracking-tight transition-colors",
                      isActive(link.href) ? "text-volt" : "text-white/85 hover:text-white"
                    )}
                  >
                    {t(link.labelKey)}
                    <ArrowUpRight size={18} className="text-white/25" />
                  </Link>
                )
              )}
            </div>

            <p className="eyebrow mt-6 text-white/35">{t("nav.shopBySport")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {SHOP_MENU.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl border border-white/10 px-3 py-2.5 text-[13px] text-white/70"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              {languages.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLocale(l.code as typeof locale)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] transition",
                    locale === l.code ? "border-volt bg-volt text-ink" : "border-white/15 text-white/60"
                  )}
                >
                  {l.name}
                </button>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <Link href="/account" className="btn-outline-light !py-3 !text-[11px]">
                <User size={14} /> {t("action.account")}
              </Link>
              <Link href="/design-studio" className="btn-volt !py-3 !text-[11px]">
                {t("nav.startDesigning")}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Search overlay with instant results */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink-900/80 px-4 pt-24 backdrop-blur-md">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-ink-800/95 shadow-lift">
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <Search size={19} className="text-white/40" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={listening ? t("action.listening") : t("search.placeholder")}
                className="flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-white/35"
                aria-label={t("action.search")}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearchOpen(false);
                  if (e.key === "Enter") submitSearch();
                }}
              />
              <button
                onClick={startVoiceSearch}
                className={cn(
                  "rounded-lg p-1.5 transition-colors",
                  listening ? "bg-red-500 text-white" : "text-white/40 hover:text-white"
                )}
                aria-label={listening ? t("action.listening") : t("action.startListening")}
              >
                <Mic size={17} />
              </button>
              <button onClick={() => setSearchOpen(false)} className="text-white/40 hover:text-white" aria-label={t("action.close")}>
                <X size={19} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto px-3 py-3">
              {query.trim().length >= 2 ? (
                searching ? (
                  <p className="px-2 py-4 text-xs text-white/40">{t("search.searching")}</p>
                ) : results.length > 0 ? (
                  results.map((product) => {
                    const image = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
                    return (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.06]"
                      >
                        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/5">
                          {image && <img src={image.url} alt={image.alt ?? product.name} className="h-full w-full object-cover" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-white">{product.name}</span>
                          <span className="block text-[11px] text-white/40">{product.category}</span>
                        </span>
                        <ArrowUpRight size={15} className="text-white/25" />
                      </Link>
                    );
                  })
                ) : (
                  <div className="px-2 py-6 text-center">
                    <p className="text-sm text-white/60">
                      {t("search.noResults")} “{query}”.
                    </p>
                    <button onClick={submitSearch} className="mt-2 text-xs font-semibold text-volt underline">
                      {t("search.browseShop")}
                    </button>
                  </div>
                )
              ) : (
                <>
                  <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/35">
                    {t("search.suggested")}
                  </p>
                  <div className="flex flex-wrap gap-2 px-2">
                    {[
                      t("search.cricketJersey"),
                      t("search.footballKit"),
                      t("search.customJersey"),
                      t("search.teamOrder"),
                    ].map((s) => (
                      <button
                        key={s}
                        onClick={() => setQuery(s.trim())}
                        className="rounded-full border border-white/12 px-3 py-1.5 text-[12px] text-white/60 transition hover:border-volt/50 hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2 px-2">
                    <Link
                      href="/design-studio"
                      onClick={() => setSearchOpen(false)}
                      className="btn-volt flex-1 !py-2.5 !text-[10px]"
                    >
                      {t("nav.openStudio")}
                    </Link>
                    <Link
                      href="/shop"
                      onClick={() => setSearchOpen(false)}
                      className="btn-outline-light flex-1 !py-2.5 !text-[10px]"
                    >
                      {t("action.shopAll")}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

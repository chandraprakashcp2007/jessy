import { PersistentMap } from "../persistence/store";
import { BadRequestException, Injectable } from "@nestjs/common";

// In production, this service queries Prisma for Product, ProductVariant, ProductImage, Category, Review.
// This stub returns realistic catalogue data so the frontend and API explorer work end-to-end.

interface ProductOverride {
  stockStatus?: string;
  active?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}
const productOverrides = new PersistentMap<ProductOverride>("product_inventory");
const STOCK_STATUSES = new Set(["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "MADE_TO_ORDER"]);

export interface PriceTier {
  minQuantity: number;
  maxQuantity: number;
  unitPrice: number;
}

export interface SizeChartEntry {
  size: string;
  chestCm: number;
  waistCm: number;
  lengthCm: number;
  shoulderCm?: number;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category: string;
  categorySlug: string;
  manufacturer: string;
  version: string;
  fit: string;
  fabric: string;
  construction: string;
  features: string[];
  basePrice: number;
  compareAtPrice?: number;
  priceTiers: PriceTier[];
  badges: string[];
  isCustomisable: boolean;
  requiresTailoring: boolean;
  rating: number;
  reviewCount: number;
  colours: Array<{ name: string; hex: string }>;
  sizes: string[];
  sizeChart: SizeChartEntry[];
  sampleEligible: boolean;
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  isFeatured: boolean;
  isBestSeller: boolean;
  stockStatus: string;
  hasSizeChart: boolean;
}

const CATALOGUE: ProductItem[] = [
  {
    id: "1",
    name: "Pro Cricket Jersey — Navy",
    slug: "pro-cricket-jersey-navy",
    description: "Full-sleeve professional cricket jersey in deep navy with lime accents. Moisture-wicking fabric, reinforced shoulder seams, and fully customisable player name, number, logo, and sponsor placement.",
    shortDescription: "Full-sleeve cricket jersey with lime accents.",
    category: "Cricket",
    categorySlug: "cricket",
    manufacturer: "spized",
    version: "Men's",
    fit: "Regular",
    fabric: "Dry-Fit",
    construction: "Reinforced shoulder seams, flatlock stitching",
    features: ["Moisture-wicking fabric", "Reinforced shoulder seams", "Custom name and number", "Logo and sponsor placement", "Available in 3 sizes per colour"],
    basePrice: 1899,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 1899 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 1699 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 1549 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 1399 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 1249 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 1149 },
    ],
    badges: ["Bestseller", "Customisable"],
    isCustomisable: true,
    requiresTailoring: false,
    rating: 4.6,
    reviewCount: 128,
    colours: [
      { name: "Navy", hex: "#101B2D" },
      { name: "Lime", hex: "#C8F000" },
      { name: "White", hex: "#FFFFFF" },
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: true,
    images: [
      { url: "/images/pro-cricket-jersey-navy.jpg", alt: "Pro Cricket Jersey — Navy, front view", isPrimary: true },
    ],
    isFeatured: true,
    isBestSeller: true,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "2",
    name: "Action Football Kit — Green",
    slug: "action-football-kit-green",
    description: "Long-sleeve football jersey and shorts set in electric green.",
    shortDescription: "Football jersey and shorts set in electric green.",
    category: "Football",
    categorySlug: "football",
    manufacturer: "spized",
    version: "Unisex",
    fit: "Regular",
    fabric: "Dry-Fit",
    construction: "Flatlock seams, ribbed cuffs",
    features: ["Jersey and shorts set", "Custom name and number", "Logo placement", "Team and sponsor branding"],
    basePrice: 2199,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 2199 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 1999 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 1849 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 1699 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 1549 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 1449 },
    ],
    badges: ["Customisable"],
    isCustomisable: true,
    requiresTailoring: false,
    rating: 4.5,
    reviewCount: 94,
    colours: [{ name: "Green", hex: "#38A169" }],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: true,
    images: [
      { url: "/images/action-football-kit-green.jpg", alt: "Action Football Kit — Green, front view", isPrimary: true },
    ],
    isFeatured: true,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "3",
    name: "Street Basketball Jersey — Black",
    slug: "street-basketball-jersey-black",
    description: "Modern basketball jersey in matte black with bold colour block panels.",
    shortDescription: "Modern basketball jersey in matte black.",
    category: "Basketball",
    categorySlug: "basketball",
    manufacturer: "spized",
    version: "Men's",
    fit: "Slim",
    fabric: "Dry-Fit",
    construction: "Colour-block panels, raglan sleeve",
    features: ["Slim athletic fit", "Colour-block panels", "Custom name and number", "Logo placement"],
    basePrice: 1499,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 1499 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 1349 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 1249 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 1149 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 1049 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 949 },
    ],
    badges: ["Bestseller", "Slim Fit", "Customisable"],
    isCustomisable: true,
    requiresTailoring: false,
    rating: 4.4,
    reviewCount: 76,
    colours: [{ name: "Black", hex: "#242B35" }],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: true,
    images: [
      { url: "/images/street-basketball-jersey-black.jpg", alt: "Street Basketball Jersey — Black, front view", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: true,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "5",
    name: "Kabaddi Competition Kit — Blue",
    slug: "kabaddi-competition-kit-blue",
    description: "Traditional and modern kabaddi kit in royal blue.",
    shortDescription: "Kabaddi competition kit in royal blue.",
    category: "Kabaddi",
    categorySlug: "kabaddi",
    manufacturer: "spized",
    version: "Men's",
    fit: "Regular",
    fabric: "Standard Performance",
    construction: " reinforced side panels, cotton-blend body",
    features: ["Jersey and shorts set", "Custom name and number", "Logo placement", "Team branding"],
    basePrice: 1199,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 1199 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 1099 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 1019 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 929 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 839 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 749 },
    ],
    badges: ["Customisable"],
    isCustomisable: true,
    requiresTailoring: false,
    rating: 4.2,
    reviewCount: 23,
    colours: [{ name: "Blue", hex: "#2B6CB0" }],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: true,
    images: [
      { url: "/images/kabaddi-competition-kit-blue.jpg", alt: "Kabaddi Competition Kit — Blue, front view", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "6",
    name: "Badminton Training Jersey — Red",
    slug: "badminton-training-jersey-red",
    description: "Lightweight badminton jersey in vibrant red.",
    shortDescription: "Lightweight badminton jersey in red.",
    category: "Badminton",
    categorySlug: "badminton",
    manufacturer: "spized",
    version: "Unisex",
    fit: "Regular",
    fabric: "Dry-Fit",
    construction: "Mesh back panel, lightweight bodyside",
    features: ["Lightweight", "Breathable mesh back", "Quick-drying", "Unisex fit"],
    basePrice: 999,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 999 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 929 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 859 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 789 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 719 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 649 },
    ],
    badges: ["Dry-Fit"],
    isCustomisable: false,
    requiresTailoring: false,
    rating: 4.1,
    reviewCount: 37,
    colours: [{ name: "Red", hex: "#E53E3E" }],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: false,
    images: [
      { url: "/images/badminton-training-jersey-red.jpg", alt: "Badminton Training Jersey — Red, front view", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "7",
    name: "Kho Kho Track Top — Maroon",
    slug: "kho-kho-track-top-maroon",
    description: "Maroon track top for kho kho practice and matches.",
    shortDescription: "Maroon track top for kho kho.",
    category: "Kho Kho",
    categorySlug: "kho-kho",
    manufacturer: "spized",
    version: "Men's",
    fit: "Regular",
    fabric: "Standard Performance",
    construction: "Ribbed collar and cuffs, side zipper",
    features: ["Ribbed collar and cuffs", "Side zipper", "Regular fit", "Practice and match use"],
    basePrice: 799,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 799 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 749 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 699 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 649 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 599 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 549 },
    ],
    badges: [],
    isCustomisable: false,
    requiresTailoring: false,
    rating: 4.0,
    reviewCount: 18,
    colours: [{ name: "Maroon", hex: "#800020" }],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: false,
    images: [
      { url: "/images/kho-kho-track-top-maroon.jpg", alt: "Kho Kho Track Top — Maroon, front view", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "8",
    name: "Elite Training Tee — Heather Grey",
    slug: "elite-training-tee-heather",
    description: "Versatile training tee for gym, running, and fitness.",
    shortDescription: "Versatile training tee in heather grey.",
    category: "Training Wear",
    categorySlug: "training-wear",
    manufacturer: "spized",
    version: "Unisex",
    fit: "Regular",
    fabric: "Standard Performance",
    construction: "Dual-needle hem, reinforced shoulder",
    features: ["Versatile training tee", "Reinforced shoulder", "Dual-needle hem", "Unisex fit"],
    basePrice: 599,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 599 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 559 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 519 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 479 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 439 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 399 },
    ],
    badges: ["Bestseller"],
    isCustomisable: false,
    requiresTailoring: false,
    rating: 4.5,
    reviewCount: 205,
    colours: [
      { name: "Heather Grey", hex: "#B0B3B8" },
      { name: "Black", hex: "#242B35" },
      { name: "Navy", hex: "#101B2D" },
    ],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    sizeChart: [
      { size: "XS", chestCm: 102, waistCm: 76, lengthCm: 62, shoulderCm: 44 },
      { size: "S", chestCm: 107, waistCm: 81, lengthCm: 64, shoulderCm: 46 },
      { size: "M", chestCm: 112, waistCm: 86, lengthCm: 66, shoulderCm: 48 },
      { size: "L", chestCm: 117, waistCm: 91, lengthCm: 68, shoulderCm: 50 },
      { size: "XL", chestCm: 122, waistCm: 96, lengthCm: 70, shoulderCm: 52 },
      { size: "XXL", chestCm: 127, waistCm: 102, lengthCm: 72, shoulderCm: 54 },
    ],
    sampleEligible: false,
    images: [
      { url: "/images/elite-training-tee-heather.jpg", alt: "Elite Training Tee — Heather Grey, front view", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: true,
    stockStatus: "IN_STOCK",
    hasSizeChart: true,
  },
  {
    id: "9",
    name: "Ultra Absorbency Sports Towel",
    slug: "ultra-absorbency-towel",
    description: "Compact microfibre sports towel. Quick-drying and lightweight.",
    shortDescription: "Compact microfibre sports towel.",
    category: "Accessories",
    categorySlug: "accessories",
    manufacturer: "spized",
    version: "Unisex",
    fit: "One Size",
    fabric: "Microfibre",
    construction: "Quick-dry microfibre, hemmed edges",
    features: ["Compact and lightweight", "Quick-drying", "Hemmed edges", "Unisex"],
    basePrice: 349,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 349 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 329 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 309 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 289 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 269 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 249 },
    ],
    badges: [],
    isCustomisable: false,
    requiresTailoring: false,
    rating: 4.3,
    reviewCount: 88,
    colours: [
      { name: "Blue", hex: "#3182CE" },
      { name: "Green", hex: "#38A169" },
      { name: "Black", hex: "#242B35" },
    ],
    sizes: ["One Size"],
    sizeChart: [
      { size: "One Size", chestCm: 0, waistCm: 0, lengthCm: 0, shoulderCm: 0 },
    ],
    sampleEligible: false,
    images: [
      { url: "/images/ultra-absorbency-towel.jpg", alt: "Ultra Absorbency Sports Towel, folded", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: false,
  },
  {
    id: "10",
    name: "Team Grip Sports Socks (Pair)",
    slug: "team-grip-sports-socks",
    description: "Cushioned sports socks with grippy sole for indoor and outdoor play.",
    shortDescription: "Cushioned sports socks with grippy sole.",
    category: "Accessories",
    categorySlug: "accessories",
    manufacturer: "spized",
    version: "Unisex",
    fit: "Regular",
    fabric: "Cushioned cotton blend",
    construction: "Grippy sole, cushioned footbed",
    features: ["Cushioned footbed", "Grippy sole", "Indoor and outdoor use", "Unisex"],
    basePrice: 199,
    priceTiers: [
      { minQuantity: 1, maxQuantity: 4, unitPrice: 199 },
      { minQuantity: 5, maxQuantity: 9, unitPrice: 189 },
      { minQuantity: 10, maxQuantity: 24, unitPrice: 179 },
      { minQuantity: 25, maxQuantity: 49, unitPrice: 169 },
      { minQuantity: 50, maxQuantity: 99, unitPrice: 159 },
      { minQuantity: 100, maxQuantity: 9999, unitPrice: 149 },
    ],
    badges: [],
    isCustomisable: false,
    requiresTailoring: false,
    rating: 4.2,
    reviewCount: 56,
    colours: [
      { name: "White", hex: "#FFFFFF" },
      { name: "Black", hex: "#242B35" },
      { name: "Navy", hex: "#101B2D" },
    ],
    sizes: ["S", "M", "L"],
    sizeChart: [],
    sampleEligible: false,
    images: [
      { url: "/images/team-grip-sports-socks.jpg", alt: "Team Grip Sports Socks, pair", isPrimary: true },
    ],
    isFeatured: false,
    isBestSeller: false,
    stockStatus: "IN_STOCK",
    hasSizeChart: false,
  },
];

@Injectable()
export class ProductsService {
  priceFor(product: ProductItem, quantity: number): number {
    const tier = product.priceTiers
      .filter((t) => quantity >= t.minQuantity && quantity <= t.maxQuantity)
      .sort((a, b) => a.minQuantity - b.minQuantity)
      .pop();
    return tier?.unitPrice ?? product.basePrice;
  }

  /** Staff-set stock status and visibility, stored durably over the code catalogue. */
  private get catalogue(): ProductItem[] {
    return CATALOGUE.map((p) => {
      const o = productOverrides.get(p.id);
      return o ? { ...p, stockStatus: o.stockStatus ?? p.stockStatus } : p;
    }).filter((p) => productOverrides.get(p.id)?.active !== false);
  }

  /** Staff: every product including hidden ones, with its override. */
  adminList() {
    return CATALOGUE.map((p) => {
      const o = productOverrides.get(p.id);
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        category: p.category,
        basePrice: p.basePrice,
        stockStatus: o?.stockStatus ?? p.stockStatus,
        active: o?.active !== false,
        updatedAt: o?.updatedAt ?? null,
        updatedBy: o?.updatedBy ?? null,
      };
    });
  }

  setInventory(productId: string, input: { stockStatus?: unknown; active?: unknown }, by: string) {
    const product = CATALOGUE.find((p) => p.id === productId || p.slug === productId);
    if (!product) return null;
    const current = productOverrides.get(product.id) ?? {};
    const next: ProductOverride = { ...current, updatedAt: new Date().toISOString(), updatedBy: by };
    if (input.stockStatus !== undefined) {
      const status = String(input.stockStatus).toUpperCase();
      if (!STOCK_STATUSES.has(status)) {
        throw new BadRequestException(`stockStatus must be one of ${Array.from(STOCK_STATUSES).join(", ")}.`);
      }
      next.stockStatus = status;
    }
    if (input.active !== undefined) {
      if (typeof input.active !== "boolean") throw new BadRequestException("active must be true or false.");
      next.active = input.active;
    }
    productOverrides.set(product.id, next);
    return this.adminList().find((p) => p.id === product.id);
  }

  /** Whether a product can be added to a cart right now. */
  isPurchasable(productIdOrSlug: string) {
    const o = productOverrides.get(
      CATALOGUE.find((p) => p.id === productIdOrSlug || p.slug === productIdOrSlug)?.id ?? productIdOrSlug,
    );
    return !o || (o.active !== false && o.stockStatus !== "OUT_OF_STOCK");
  }

  async findAll(options?: {
    category?: string;
    q?: string;
    sort?: string;
    page?: number;
    pageSize?: number;
  }) {
    let items = [...this.catalogue];

    if (options?.category && options.category !== "all") {
      items = items.filter((p) => p.categorySlug === options.category || p.category === options.category);
    }

    if (options?.q) {
      const q = options.q.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.colours.some((c) => c.name.toLowerCase().includes(q))
      );
    }

    switch (options?.sort) {
      case "price-asc":
        items.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case "price-desc":
        items.sort((a, b) => b.basePrice - a.basePrice);
        break;
      case "rating":
        items.sort((a, b) => b.rating - a.rating);
        break;
      case "name":
        items.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        items.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }

    const page = Math.max(1, options?.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, options?.pageSize ?? 20));
    const start = (page - 1) * pageSize;
    const paged = items.slice(start, start + pageSize);

    return {
      data: paged,
      meta: {
        total: items.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(items.length / pageSize)),
      },
    };
  }

  async findOne(slug: string) {
    const product = this.catalogue.find((p) => p.slug === slug);
    if (!product) {
      return null;
    }
    return { data: product };
  }

  async findBySlug(slug: string) {
    return this.findOne(slug);
  }

  async featured() {
    return { data: this.catalogue.filter((p) => p.isFeatured) };
  }

  async bestSellers() {
    return { data: this.catalogue.filter((p) => p.isBestSeller) };
  }

  async categories() {
    const cats = Array.from(new Set(CATALOGUE.map((p) => ({ name: p.category, slug: p.categorySlug }))));
    return { data: cats };
  }

  async getPrice(productId: string, quantity: number) {
    const product = CATALOGUE.find((p) => p.id === productId);
    if (!product) {
      return { success: false, message: "Product not found." };
    }
    return {
      success: true,
      data: {
        productId: product.id,
        productName: product.name,
        quantity,
        unitPrice: this.priceFor(product, quantity),
        total: this.priceFor(product, quantity) * quantity,
      },
    };
  }

  async getSizeChart(slug: string) {
    const product = CATALOGUE.find((p) => p.slug === slug);
    if (!product) {
      return { success: false, message: "Product not found." };
    }
    if (!product.hasSizeChart || product.sizeChart.length === 0) {
      return { success: false, message: "No size chart for this product." };
    }
    return { success: true, data: product.sizeChart };
  }

  async sampleEligibility(slug: string) {
    const product = CATALOGUE.find((p) => p.slug === slug);
    if (!product) {
      return { success: false, message: "Product not found." };
    }
    if (!product.sampleEligible) {
      return { success: true, data: { eligible: false, message: "Samples are not available for this product." } };
    }
    return {
      success: true,
      data: {
        eligible: true,
        message: "Sample available. The sample reflects the base product; designs are confirmed after the graphics team checks your artwork.",
      },
    };
  }
}

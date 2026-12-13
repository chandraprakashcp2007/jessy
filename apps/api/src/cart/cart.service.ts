import { BadRequestException, Injectable, OnModuleInit } from "@nestjs/common";
import { PersistentMap } from "../persistence/store";
import { ProductsService } from "../products/products.service";
import {
  FALLBACK_BASE_PRICE,
  priceCustomisation,
  type PriceBreakdownLine,
} from "./customisation-pricing";

// Cart storage is in-memory because this workspace has no PostgreSQL instance.
// The Prisma schema already models Cart/CartItem including designId + designData,
// so this service is the only piece that needs swapping for real persistence.

export interface CartItemInput {
  productId: string;
  variantId?: string;
  productSlug?: string;
  name: string;
  colour?: string;
  size?: string;
  quantity: number;
  /** Ignored for pricing — the server always reprices. Kept for API compatibility. */
  unitPrice?: number;
  designData?: Record<string, any>;
  designId?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  slug?: string;
  variantId?: string;
  /** Catalogue image for the selected product. Never shared between cart lines. */
  imageUrl?: string;
  colour?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  unitPriceBreakdown: PriceBreakdownLine[];
  designData?: Record<string, any>;
  designId?: string;
}

@Injectable()
export class CartService implements OnModuleInit {
  private carts = new PersistentMap<CartItem[]>("carts");
  /** Coupon applied to each user's cart. The discount is computed here, never by the browser. */
  private appliedCoupons = new PersistentMap<{ code: string; percent: number }>("cart_coupons");

  /**
   * Valid codes come from COUPON_CODES ("CODE:percent,CODE2:percent"). Outside production
   * the development code SAVE10 exists when nothing is configured; production has no
   * coupons until the business configures them.
   */
  /** Configured coupon codes (from COUPON_CODES) for the admin dashboard. */
  couponCodes() {
    return Array.from(this.couponTable().entries()).map(([code, percent]) => ({ code, percent }));
  }

  private couponTable(): Map<string, number> {
    const env = process.env as Record<string, string | undefined>;
    const raw = env["COUPON_CODES"] ?? (env["NODE_ENV"] === "production" ? "" : "SAVE10:10");
    const table = new Map<string, number>();
    for (const entry of raw.split(",")) {
      const [code, percent] = entry.split(":").map((part) => part?.trim());
      const value = Number(percent);
      if (code && Number.isFinite(value) && value > 0 && value <= 90) table.set(code.toUpperCase(), value);
    }
    return table;
  }

  constructor(private readonly products: ProductsService) {}

  /**
   * Starts the demo customer's cart with two lines so the cart and checkout screens
   * are testable immediately after sign-in. In-memory, like the rest of the cart.
   */
  async onModuleInit() {
    // Development only: production carts start empty.
    if (process.env["NODE_ENV"] === "production") return;
    if (this.carts.size > 0) return;
    const demo: CartItemInput[] = [
      {
        productId: "pro-cricket-jersey-navy",
        productSlug: "pro-cricket-jersey-navy",
        name: "Pro Cricket Jersey — Navy",
        colour: "Navy",
        size: "L",
        quantity: 2,
      },
      {
        productId: "kabaddi-competition-kit-blue",
        productSlug: "kabaddi-competition-kit-blue",
        name: "Kabaddi Competition Kit — Blue",
        colour: "Blue",
        size: "M",
        quantity: 1,
      },
    ];

    for (const item of demo) {
      await this.addItem("usr_customer", item);
    }
  }

  /** Resolves the catalogue price and the product image for a cart line. */
  private async priceLine(input: CartItemInput): Promise<{ unitPrice: number; breakdown: PriceBreakdownLine[]; slug?: string; imageUrl?: string }> {
    const lookup = input.productSlug || input.productId;
    let basePrice = FALLBACK_BASE_PRICE;
    let slug: string | undefined;
    let imageUrl: string | undefined;

    if (lookup) {
      const found = await this.products.findOne(lookup);
      if (found?.data) {
        basePrice = found.data.basePrice;
        slug = found.data.slug;
        imageUrl = found.data.images.find((image) => image.isPrimary)?.url ?? found.data.images[0]?.url;
      }
    }

    const priced = priceCustomisation(basePrice, input.designData as any);
    return { ...priced, slug, imageUrl };
  }

  /** Adds the product image to lines saved before image support existed. */
  private async withImages(items: CartItem[]): Promise<CartItem[]> {
    return Promise.all(
      items.map(async (item) => {
        if (item.imageUrl) return item;
        const { imageUrl } = await this.priceLine({ productId: item.productId, productSlug: item.slug, name: item.name, quantity: item.quantity });
        return { ...item, imageUrl };
      })
    );
  }

  async getCart(userId: string) {
    const items = await this.withImages(this.carts.get(userId) ?? []);
    const itemsAmount = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const coupon = items.length ? this.appliedCoupons.get(userId) : undefined;
    const discount = coupon ? Math.round(itemsAmount * (coupon.percent / 100)) : 0;
    const shipping = itemsAmount > 1999 || itemsAmount === 0 ? 0 : 99;
    const tax = 0;
    const total = itemsAmount - discount + shipping + tax;
    return {
      data: items.map((i) => ({ ...i, lineTotal: i.unitPrice * i.quantity })),
      summary: {
        itemsAmount,
        discount,
        shipping,
        tax,
        total,
        currency: "INR",
        persistence: "memory",
        couponCode: coupon?.code,
        couponPercent: coupon?.percent,
      },
    };
  }

  async addItem(userId: string, input: CartItemInput) {
    if (!input?.productId) throw new BadRequestException("A productId is required.");
    if (!this.products.isPurchasable(input.productSlug ?? input.productId)) {
      throw new BadRequestException("This product is currently unavailable.");
    }
    const quantity = Math.max(1, Math.min(10, Number(input.quantity) || 1));
    const { unitPrice, breakdown, slug, imageUrl } = await this.priceLine({ ...input, quantity });

    const items = this.carts.get(userId) ?? [];
    const existing = items.find(
      (i) =>
        i.productId === input.productId &&
        i.colour === input.colour &&
        i.size === input.size &&
        (i.designId ?? null) === (input.designId ?? null)
    );

    if (existing) {
      existing.quantity = Math.min(10, existing.quantity + quantity);
      existing.unitPrice = unitPrice;
      existing.unitPriceBreakdown = breakdown;
      existing.imageUrl = existing.imageUrl ?? imageUrl;
      existing.variantId = existing.variantId ?? input.variantId;
    } else {
      items.push({
        id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        productId: input.productId,
        name: input.name,
        slug,
        variantId: input.variantId,
        imageUrl,
        colour: input.colour,
        size: input.size,
        quantity,
        unitPrice,
        unitPriceBreakdown: breakdown,
        designData: input.designData,
        designId: input.designId,
      });
    }
    this.carts.set(userId, items);
    return { success: true, data: await this.getCart(userId), message: "Price calculated by the server." };
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const items = this.carts.get(userId);
    if (!items) throw new Error("Cart not found");
    const item = items.find((i) => i.id === itemId);
    if (!item) throw new Error("Cart item not found");
    if (quantity < 1) {
      items.splice(items.indexOf(item), 1);
    } else {
      item.quantity = Math.min(10, quantity);
    }
    this.carts.set(userId, items);
    return { success: true, data: await this.getCart(userId) };
  }

  async removeItem(userId: string, itemId: string) {
    const items = this.carts.get(userId);
    if (!items) throw new Error("Cart not found");
    const idx = items.findIndex((i) => i.id === itemId);
    if (idx === -1) throw new Error("Cart item not found");
    items.splice(idx, 1);
    this.carts.set(userId, items);
    return { success: true, data: await this.getCart(userId) };
  }

  async clearCart(userId: string) {
    // Stored as an empty list (not deleted) so a restart cannot bring back seeded lines.
    this.carts.set(userId, []);
    this.appliedCoupons.delete(userId);
    return {
      success: true,
      data: { data: [], summary: { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 } },
    };
  }

  async applyCoupon(userId: string, code: string) {
    const normalised = (code ?? "").trim().toUpperCase();
    const percent = this.couponTable().get(normalised);
    if (percent) {
      this.appliedCoupons.set(userId, { code: normalised, percent });
      return { success: true, data: { code: normalised, discountPercent: percent }, message: "Coupon applied." };
    }
    return { success: false, message: "Invalid or expired coupon code." };
  }

  async removeCoupon(userId: string) {
    this.appliedCoupons.delete(userId);
    return { success: true };
  }
}

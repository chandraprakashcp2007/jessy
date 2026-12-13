// Typed API client for the Spized backend.
// During development the Next app proxies requests through /api/proxy so cookies and
// credentials behave normally. In production the frontend calls the backend directly.
import { API_URL } from "./config";
import { refreshAccessToken } from "./session";

export interface ApiPriceTier {
  minQuantity: number;
  maxQuantity: number;
  unitPrice: number;
}

export interface ApiProduct {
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
  priceTiers: ApiPriceTier[];
  badges: string[];
  isCustomisable: boolean;
  requiresTailoring: boolean;
  rating: number;
  reviewCount: number;
  colours: Array<{ name: string; hex: string }>;
  sizes: string[];
  sizeChart: Array<{ size: string; chestCm: number; waistCm: number; lengthCm: number; shoulderCm?: number }>;
  sampleEligible: boolean;
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  isFeatured: boolean;
  isBestSeller: boolean;
  stockStatus: string;
  hasSizeChart: boolean;
}

export interface ApiCartItem {
  id: string;
  productId: string;
  name: string;
  slug?: string;
  colour?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  /** Catalogue image resolved by the API for this exact product. */
  imageUrl?: string;
  variantId?: string;
  lineTotal?: number;
  designData?: Record<string, unknown>;
  designId?: string;
}

export interface ApiCartSummary {
  itemsAmount: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  /** Coupon the server applied; the discount above already reflects it. */
  couponCode?: string;
  couponPercent?: number;
}

export interface ApiCart {
  data: ApiCartItem[];
  summary: ApiCartSummary;
}

export interface ApiPaginated<T> {
  data: T[];
  meta?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

function proxyPath(path: string): string {
  return `/api/proxy?path=${encodeURIComponent(path)}`;
}

async function request<T>(
  path: string,
  options?: { method?: string; body?: unknown; auth?: string }
): Promise<T> {
  const send = (auth?: string) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (auth) {
      // Callers pass the raw JWT; the backend guard expects the "Bearer" scheme.
      headers["Authorization"] = `Bearer ${auth.replace(/^Bearer\s+/i, "")}`;
    }
    return fetch(proxyPath(path), {
      method: options?.method ?? "GET",
      headers,
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });
  };

  let res = await send(options?.auth);

  // Access tokens expire after 15 minutes. Swap the refresh token for a new one
  // and retry once, instead of failing every signed-in page with "Invalid token."
  if (res.status === 401) {
    const freshToken = await refreshAccessToken();
    if (!freshToken) {
      throw new ApiError("Your session has expired. Please sign in again.");
    }
    res = await send(freshToken);
  }

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  // Backend returns { success, data?, message? } on most endpoints.
  if (!res.ok || json.success === false) {
    throw new ApiError(
      (json.message as string) || `Request failed: ${res.status}`
    );
  }

  return (json.data ?? json) as T;
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

// ---------- Products ----------

export interface ApiProductPrice {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ApiSizeChartEntry {
  size: string;
  chestCm: number;
  waistCm: number;
  lengthCm: number;
  shoulderCm?: number;
}

export interface ApiSampleEligibility {
  eligible: boolean;
  message?: string;
}

export async function fetchProducts(options?: {
  category?: string;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}): Promise<ApiPaginated<ApiProduct>> {
  const params = new URLSearchParams();
  if (options?.category) params.set("category", options.category);
  if (options?.q) params.set("q", options.q);
  if (options?.sort) params.set("sort", options.sort);
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  const qs = params.toString();
  const res = await fetch(proxyPath(`/products${qs ? `?${qs}` : ""}`), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const data = (json.data as ApiProduct[]) ?? [];
  const meta = (json.meta as { total: number; page: number; pageSize: number; totalPages: number } | undefined) ?? undefined;
  return { data, meta } as ApiPaginated<ApiProduct>;
}

export async function fetchProductBySlug(slug: string): Promise<ApiProduct | null> {
  const res = await fetch(proxyPath(`/products/${slug}`), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  // Backend returns the product directly as the data field.
  const product = (json.data as ApiProduct) ?? null;
  return product;
}

export async function fetchFeaturedProducts(): Promise<ApiProduct[]> {
  return request<ApiProduct[]>("/products/featured");
}

export async function fetchBestSellerProducts(): Promise<ApiProduct[]> {
  return request<ApiProduct[]>("/products/bestsellers");
}

// ---------- Cart ----------

export async function fetchCart(auth: string): Promise<ApiCart> {
  const res = await fetch(proxyPath("/cart"), {
    method: "GET",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const data = (json.data as ApiCartItem[]) ?? [];
  const summary = (json.summary as ApiCartSummary) ?? { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  return { data, summary };
}

export async function addCartItem(
  auth: string,
  item: {
    productId: string;
    variantId?: string;
    productSlug?: string;
    name: string;
    colour?: string;
    size?: string;
    quantity: number;
    /** Kept for compatibility; the backend always recalculates the price. */
    unitPrice?: number;
    designData?: Record<string, unknown>;
    designId?: string;
  }
): Promise<ApiCart> {
  const res = await fetch(proxyPath("/cart/items"), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
    body: JSON.stringify(item),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const payload = json.data as ApiCart | undefined;
  const data = (payload?.data as ApiCartItem[]) ?? [];
  const summary = (payload?.summary as ApiCartSummary) ?? { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  return { data, summary };
}

export async function updateCartItem(
  auth: string,
  itemId: string,
  quantity: number
): Promise<ApiCart> {
  const res = await fetch(proxyPath(`/cart/items/${itemId}`), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
    body: JSON.stringify({ quantity }),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const payload = json.data as ApiCart | undefined;
  const data = (payload?.data as ApiCartItem[]) ?? [];
  const summary = (payload?.summary as ApiCartSummary) ?? { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  return { data, summary };
}

export async function removeCartItem(auth: string, itemId: string): Promise<ApiCart> {
  const res = await fetch(proxyPath(`/cart/items/${itemId}`), {
    method: "DELETE",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const payload = json.data as ApiCart | undefined;
  const data = (payload?.data as ApiCartItem[]) ?? [];
  const summary = (payload?.summary as ApiCartSummary) ?? { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  return { data, summary };
}

export async function removeCartCoupon(auth: string): Promise<void> {
  await request<unknown>("/cart/coupon", { method: "DELETE", auth });
}

export async function applyCartCoupon(auth: string, code: string): Promise<{
  code?: string;
  discountPercent?: number;
  message?: string;
  success: boolean;
}> {
  const res = await fetch(proxyPath("/cart/coupon"), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
    body: JSON.stringify({ code }),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  return {
    success: !!json.success,
    message: (json.message as string) ?? undefined,
    code: (json.code as string) ?? undefined,
    discountPercent: (json.discountPercent as number) ?? undefined,
  };
}

export async function clearCart(auth: string): Promise<ApiCart> {
  const res = await fetch(proxyPath("/cart/clear"), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
    body: JSON.stringify({}),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  // `/cart/clear` nests the cart under `data`: { success, data: { data, summary } }.
  const payload = json.data as
    | { data?: ApiCartItem[]; summary?: ApiCartSummary }
    | ApiCartItem[]
    | undefined;
  const data = Array.isArray(payload) ? payload : payload?.data ?? [];
  const summary =
    (!Array.isArray(payload) ? payload?.summary : undefined) ??
    (json.summary as ApiCartSummary) ??
    { itemsAmount: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  return { data, summary };
}

// ---------- Organisations, quotations and purchase orders ----------

export interface ApiOrganisation {
  id: string;
  name: string;
  slug: string;
  type: string;
  verified: boolean;
  primaryEmail?: string;
  primaryPhone?: string;
  status: string;
  createdAt: string;
}

export interface ApiOrderLine {
  productId?: string;
  productName: string;
  quantity: number;
  sizes?: string;
  colour?: string;
  customisation?: string;
}

export interface ApiQuotation {
  id: string;
  referenceNumber: string;
  organisationId: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  name: string;
  description?: string;
  status: string;
  deliveryDate?: string;
  items: number;
  itemLines: ApiOrderLine[];
  requestedAmount: number;
  requestedAt: string;
}

export interface ApiPurchaseOrder {
  id: string;
  referenceNumber: string;
  organisationId: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  poNumber: string;
  poDate?: string;
  status: string;
  items: number;
  itemLines: ApiOrderLine[];
  total: number;
  deliveryDate?: string;
  deliveryAddress?: string;
  document?: { name: string; mimeType: string; bytes: number };
  createdAt: string;
}

export async function fetchOrganisations(auth: string): Promise<ApiOrganisation[]> {
  const rows = await request<ApiOrganisation[]>("/organisations", { auth });
  return Array.isArray(rows) ? rows : [];
}

export async function registerOrganisation(
  auth: string,
  body: { name: string; type: string; primaryEmail?: string; primaryPhone?: string; registrationNumber?: string }
): Promise<ApiOrganisation> {
  return request<ApiOrganisation>("/organisations", { method: "POST", body, auth });
}

export async function fetchQuotations(auth: string, organisationId: string): Promise<ApiQuotation[]> {
  const rows = await request<ApiQuotation[]>(`/organisations/${encodeURIComponent(organisationId)}/quotations`, { auth });
  return Array.isArray(rows) ? rows : [];
}

export async function createQuotationRequest(
  auth: string,
  organisationId: string,
  body: {
    name: string;
    companyName: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    description: string;
    deliveryDate?: string;
    itemLines: ApiOrderLine[];
    submissionId: string;
  }
): Promise<ApiQuotation> {
  return request<ApiQuotation>(`/organisations/${encodeURIComponent(organisationId)}/quotations`, {
    method: "POST",
    body,
    auth,
  });
}

export async function fetchPurchaseOrders(auth: string, organisationId: string): Promise<ApiPurchaseOrder[]> {
  const rows = await request<ApiPurchaseOrder[]>(`/organisations/${encodeURIComponent(organisationId)}/purchase-orders`, { auth });
  return Array.isArray(rows) ? rows : [];
}

export async function createPurchaseOrderRequest(
  auth: string,
  organisationId: string,
  body: {
    poNumber: string;
    poDate?: string;
    companyName: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    deliveryDate?: string;
    deliveryAddress: string;
    deliveryInstructions?: string;
    itemLines: ApiOrderLine[];
    documentDataUrl?: string;
    documentName?: string;
    documentType?: string;
    submissionId: string;
  }
): Promise<ApiPurchaseOrder> {
  return request<ApiPurchaseOrder>(`/organisations/${encodeURIComponent(organisationId)}/purchase-orders`, {
    method: "POST",
    body,
    auth,
  });
}

export async function fetchAdminQuotations(auth: string): Promise<ApiQuotation[]> {
  const rows = await request<ApiQuotation[]>("/organisations/admin/quotations", { auth });
  return Array.isArray(rows) ? rows : [];
}

export async function fetchAdminPurchaseOrders(auth: string): Promise<ApiPurchaseOrder[]> {
  const rows = await request<ApiPurchaseOrder[]>("/organisations/admin/purchase-orders", { auth });
  return Array.isArray(rows) ? rows : [];
}

export async function updateQuotationStatus(auth: string, id: string, status: string): Promise<ApiQuotation> {
  return request<ApiQuotation>(`/organisations/admin/quotations/${encodeURIComponent(id)}/status`, {
    method: "PUT",
    body: { status },
    auth,
  });
}

export async function downloadPurchaseOrderDocument(auth: string, id: string): Promise<Blob> {
  const res = await fetch(proxyPath(`/organisations/admin/purchase-orders/${encodeURIComponent(id)}/document`), {
    headers: { Authorization: `Bearer ${auth}` },
  });
  if (!res.ok) throw new ApiError("Could not download the purchase order document.");
  return res.blob();
}

export async function updatePurchaseOrderStatus(auth: string, id: string, status: string): Promise<ApiPurchaseOrder> {
  return request<ApiPurchaseOrder>(`/organisations/admin/purchase-orders/${encodeURIComponent(id)}/status`, {
    method: "PUT",
    body: { status },
    auth,
  });
}

// ---------- Product price / size chart / sample ----------

export async function fetchProductPrice(productId: string, quantity: number = 1): Promise<ApiProductPrice> {
  const qs = `?quantity=${encodeURIComponent(String(quantity))}`;
  return request<ApiProductPrice>(`/products/${productId}/price${qs}`);
}

export async function fetchProductSizeChart(slug: string): Promise<ApiSizeChartEntry[]> {
  const result = await request<{ data: ApiSizeChartEntry[]; message?: string }>(`/products/${slug}/size-chart`);
  return (result as unknown as { data: ApiSizeChartEntry[] }).data ?? [];
}

export async function fetchSampleEligibility(slug: string): Promise<ApiSampleEligibility> {
  const result = await request<{ data: ApiSampleEligibility; message?: string }>(`/products/${slug}/sample`);
  return (result as unknown as { data: ApiSampleEligibility }).data ?? { eligible: false };
}

// ---------- Pin code ----------
export async function validatePinCode(pincode: string): Promise<{ pincode: string; valid: boolean; message?: string }> {
  return request<{ pincode: string; valid: boolean; message?: string }>(
    `/users/pin-code/validate?pincode=${encodeURIComponent(pincode)}`
  );
}

// ---------- AI design assistant ----------

export interface ApiDesignConcept {
  id: string;
  title: string;
  description: string;
  colours: string[];
  pattern: string;
  imageUrl: string;
  prompt: string;
}

export interface ApiAiUsage {
  used: number;
  limit: number;
  remaining: number;
  /** True when the backend has an AI provider key configured. */
  live?: boolean;
  provider?: string;
  model?: string;
  mode?: "live" | "demo";
}

export interface ApiDesignResult {
  concepts: ApiDesignConcept[];
  /** Whether these concepts came from a configured AI provider (false = demo samples). */
  live: boolean;
}

export async function generateDesignConcepts(
  auth: string,
  body: { prompt: string; referenceImage?: string }
): Promise<ApiDesignResult> {
  const res = await fetch(proxyPath("/ai/designs"), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${auth}` },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new ApiError((json.message as string) || `Request failed: ${res.status}`);
  }
  const meta = (json.meta ?? {}) as { live?: boolean; mode?: "live" | "demo" };
  return {
    concepts: (json.data as ApiDesignConcept[]) ?? [],
    live: Boolean(meta.live ?? meta.mode === "live"),
  };
}

export async function fetchAiUsage(auth: string): Promise<ApiAiUsage> {
  return request<ApiAiUsage>("/ai/usage", { auth });
}

// ---------- Voice assistant ----------
export interface ApiVoiceReply {
  reply: string;
  via: "text" | "voice";
  ttsAudioUrl?: string | null;
  language: string;
}

export interface ApiVoiceLanguageList {
  data: string[];
  acceptedForVoice: string[];
  fallbackMode: string;
  sttConfigured: boolean;
  ttsConfigured: boolean;
}

export interface ApiVoiceLanguageCheck {
  language: string;
  accepted: boolean;
  sttConfigured: boolean;
  ttsConfigured: boolean;
  demoMode: boolean;
  note?: string;
  reason?: string;
}

// Frontend-only augmentation for the language-quality bar; not sent by the backend.
// (Intentionally an empty extension; kept as a named type for callers.)
export interface ApiVoiceLanguageCheckWithDevice extends ApiVoiceLanguageCheck {
  deviceLikelySupports: "exact" | "family" | "unknown";
  browserVoices: Array<{ name: string; lang: string }>;
}

export async function fetchVoiceLanguages(auth: string): Promise<ApiVoiceLanguageList> {
  return request<ApiVoiceLanguageList>("/voice/languages", { auth });
}

export async function checkVoiceLanguage(
  auth: string,
  language: string
): Promise<ApiVoiceLanguageCheck> {
  return request<ApiVoiceLanguageCheck>("/voice/language-check?language=" + encodeURIComponent(language), { auth });
}

export async function voiceConverse(
  auth: string,
  body: { language: string; text: string; viaVoice?: boolean }
): Promise<ApiVoiceReply> {
  return request<ApiVoiceReply>("/voice/converse", { method: "POST", body, auth });
}

// ---------- 3D studio: saved designs, uploaded assets and previews ----------

export interface ApiSavedDesign {
  id: string;
  userId: string;
  productId?: string;
  name: string;
  description?: string;
  type?: string;
  configuration: Record<string, unknown>;
  previewUrl?: string | null;
  status?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiDesignAsset {
  id: string;
  url: string;
  mimeType: string;
  bytes: number;
  persistence: "memory";
  note?: string;
}

export async function saveDesign(
  auth: string,
  body: {
    name: string;
    productId?: string;
    configuration: Record<string, unknown>;
    previewUrl?: string;
    type?: string;
  }
): Promise<ApiSavedDesign> {
  return request<ApiSavedDesign>("/designs", { method: "POST", body, auth });
}

export async function listDesigns(auth: string): Promise<ApiSavedDesign[]> {
  const items = await request<ApiSavedDesign[]>("/designs", { auth });
  return Array.isArray(items) ? items : [];
}

export async function fetchDesign(auth: string, id: string): Promise<ApiSavedDesign> {
  return request<ApiSavedDesign>(`/designs/${encodeURIComponent(id)}`, { auth });
}

export async function updateDesign(
  auth: string,
  id: string,
  body: { name?: string; configuration?: Record<string, unknown>; previewUrl?: string | null; status?: string }
): Promise<ApiSavedDesign> {
  return request<ApiSavedDesign>(`/designs/${encodeURIComponent(id)}`, { method: "PUT", body, auth });
}

export async function deleteDesign(auth: string, id: string): Promise<void> {
  await request<unknown>(`/designs/${encodeURIComponent(id)}`, { method: "DELETE", auth });
}

export async function duplicateDesign(auth: string, id: string): Promise<ApiSavedDesign> {
  return request<ApiSavedDesign>(`/designs/${encodeURIComponent(id)}/duplicate`, { method: "POST", body: {}, auth });
}

export async function attachDesignPreview(
  auth: string,
  id: string,
  body: { dataUrl: string; side?: "front" | "back" | "combined" }
): Promise<{ id: string; previewUrl: string; bytes: number }> {
  return request<{ id: string; previewUrl: string; bytes: number }>(
    `/designs/${encodeURIComponent(id)}/preview`,
    { method: "POST", body, auth }
  );
}

export async function uploadDesignAsset(
  auth: string,
  body: { dataUrl: string; fileName?: string; mimeType?: string }
): Promise<ApiDesignAsset> {
  return request<ApiDesignAsset>("/designs/assets", { method: "POST", body, auth });
}

// ---------- Orders ----------
export interface ApiOrderItem {
  name: string;
  colour?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  designData?: Record<string, unknown>;
  designId?: string;
}

export type ApiOrderStatus =
  | "PENDING"
  | "PAID"
  | "DESIGN_VALIDATION"
  | "DESIGN_APPROVED"
  | "PRODUCTION_STARTED"
  | "QUALITY_CHECK"
  | "PACKED"
  | "DISPATCHED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type ApiPaymentStatus = "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "EXPIRED";

export type ApiInventoryStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "PREORDER"
  | "TAILORING_REQUIRED"
  | "UNKNOWN";

export type ApiQualityStatus = "PENDING" | "PASSED" | "FAILED" | "NOT_YET_CHECKED";

export type ApiSchedulingState = "NOT_SCHEDULED" | "SCHEDULED" | "RESCHEDULED" | "FULFILLED";

export interface ApiOrder {
  id: string;
  orderNumber: string;
  status: ApiOrderStatus;
  paymentStatus: ApiPaymentStatus;
  paymentMethod?: string;
  itemsAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  items: ApiOrderItem[];
  shippingAddress: {
    firstName: string;
    lastName: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    country?: string;
    phone?: string;
  };
  contactEmail: string;
  contactPhone: string;
  customerNotes?: string;
  preferredDeliveryDate?: string;
  preferredDeliveryTimeSlot?: string;
  inventoryStatus: ApiInventoryStatus;
  qualityStatus: ApiQualityStatus;
  qualityNotes?: string;
  schedulingState: ApiSchedulingState;
  scheduledDeliveryDate?: string;
  scheduledDeliveryTimeSlot?: string;
  paymentIntent?: string;
  createdAt: string;
  deliveredAt?: string;
  cancelledAt?: string;
}

export interface ApiOrdersList {
  data: ApiOrder[];
  meta: { total: number };
}

export interface ApiOrderPaymentConfirm {
  success: boolean;
  data: ApiOrder;
  message?: string;
}

export interface ApiOrderQualityCheck {
  success: boolean;
  data: ApiOrder;
}

export interface ApiOrderSchedule {
  success: boolean;
  data: ApiOrder;
}

export interface ApiOrderInventory {
  orderId: string;
  inventoryStatus: ApiInventoryStatus;
  qualityStatus: ApiQualityStatus;
  qualityNotes?: string;
  timestamp: string;
  source: string;
}

export async function placeOrder(
  auth: string,
  body: {
    items: {
      productId: string;
      name: string;
      colour?: string;
      size?: string;
      quantity: number;
      unitPrice: number;
      designData?: Record<string, unknown>;
      designId?: string;
    }[];
    contactEmail: string;
    contactPhone?: string;
    shippingAddress: unknown;
    paymentMethod: string;
    customerNotes?: string;
    preferredDeliveryDate?: string;
    preferredDeliveryTimeSlot?: string;
  }
): Promise<ApiOrder> {
  return request<ApiOrder>("/orders", { method: "POST", body, auth });
}

export async function fetchOrders(auth: string): Promise<ApiOrdersList> {
  // The backend answers { data: ApiOrder[], meta: { total } }; `request` unwraps `data`,
  // so re-shape it into the list envelope the pages expect.
  const data = await request<ApiOrder[]>("/orders", { auth });
  const rows = Array.isArray(data) ? data : [];
  return { data: rows, meta: { total: rows.length } };
}

export async function fetchOrder(auth: string, id: string): Promise<ApiOrder> {
  return request<ApiOrder>(`/orders/${encodeURIComponent(id)}`, { auth });
}

export async function confirmOrderPayment(
  auth: string,
  id: string,
  body: { providerPaymentId: string; provider: string }
): Promise<ApiOrderPaymentConfirm> {
  return request<ApiOrderPaymentConfirm>(`/orders/${encodeURIComponent(id)}/payment/confirm`, { method: "POST", body, auth });
}

// ---------- Payments ----------
export interface ApiPaymentIntent {
  provider: "razorpay" | "cashfree";
  providerPaymentId?: string;
  clientSecret?: string;
  redirectUrl?: string;
  paymentUrl?: string;
}

export interface ApiPaymentGatewayStatus {
  mode: "live" | "test" | "unavailable";
  provider: "razorpay" | "cashfree";
  message: string;
}

export interface ApiCheckoutSession {
  mode: "live" | "test";
  provider: "razorpay";
  keyId?: string;
  providerOrderId?: string;
  amount: number;
  currency: string;
  orderId: string;
  orderNumber: string;
  prefill?: { email?: string; contact?: string };
}

/** Whether this server can take real payments, is in local test mode, or cannot take payment. */
export async function fetchPaymentStatus(): Promise<ApiPaymentGatewayStatus> {
  return request<ApiPaymentGatewayStatus>("/payments/status");
}

export async function startPaymentCheckout(auth: string, orderId: string): Promise<ApiCheckoutSession> {
  return request<ApiCheckoutSession>("/payments/checkout", { method: "POST", body: { orderId }, auth });
}

export async function verifyPaymentCheckout(
  auth: string,
  body: {
    orderId: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
    testPayment?: boolean;
  }
): Promise<ApiOrder> {
  return request<ApiOrder>("/payments/checkout/verify", { method: "POST", body, auth });
}

/** @deprecated Customer payments use startPaymentCheckout + verifyPaymentCheckout. */
export async function createPaymentIntent(
  auth: string,
  body: {
    amount: number;
    currency?: string;
    receipt?: string;
    customerEmail: string;
    customerPhone?: string;
    paymentMethod?: string;
  }
): Promise<ApiPaymentIntent> {
  return request<ApiPaymentIntent>("/payments/intent", { method: "POST", body, auth });
}

export async function recordOrderQualityCheck(
  auth: string,
  id: string,
  body: { status: "PASSED" | "FAILED"; notes?: string }
): Promise<ApiOrderQualityCheck> {
  return request<ApiOrderQualityCheck>(`/orders/${encodeURIComponent(id)}/quality-check`, { method: "POST", body, auth });
}

export async function scheduleOrderDelivery(
  auth: string,
  id: string,
  body: { deliveryDate: string; timeSlot?: string }
): Promise<ApiOrderSchedule> {
  return request<ApiOrderSchedule>(`/orders/${encodeURIComponent(id)}/schedule`, { method: "POST", body, auth });
}

export async function fetchOrderInventory(auth: string, id: string): Promise<ApiOrderInventory> {
  return request<ApiOrderInventory>(`/orders/${encodeURIComponent(id)}/inventory`, { auth });
}

// ---------- Enquiries, newsletter and public tracking ----------

export type EnquiryKind = "CONTACT" | "CAREERS" | "BULK" | "SUPPORT";

export async function submitEnquiry(body: {
  kind: EnquiryKind;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  organisation?: string;
  role?: string;
  /** Honeypot: must stay empty. */
  website?: string;
}): Promise<{ id: string; createdAt: string }> {
  return request("/contact", { method: "POST", body });
}

export async function subscribeNewsletter(email: string, source = "footer"): Promise<{ message?: string }> {
  return request("/newsletter/subscribe", { method: "POST", body: { email, source } });
}

export interface ApiTracking {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  paidAt?: string;
  deliveredAt?: string;
  scheduledDeliveryDate?: string;
  itemCount: number;
  city?: string;
  history: Array<{ status: string; at: string }>;
}

export async function trackOrder(orderNumber: string, email: string): Promise<ApiTracking> {
  const q = `orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`;
  return request(`/tracking?${q}`);
}

// ---------- Teams ----------

export interface ApiTeam {
  id: string;
  name: string;
  slug: string;
  type: string;
  sport?: string;
  description?: string;
  primaryColour?: string;
  secondaryColour?: string;
  managerId?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  memberCount?: number;
  sizesCollected?: number;
  access?: "MANAGER" | "MEMBER";
}

export interface ApiTeamMember {
  id: string;
  teamId: string;
  userId?: string;
  name: string;
  email?: string;
  phone?: string;
  jerseyNumber?: string;
  position?: string;
  shirtSize?: string;
  chestSize?: string;
  waistSize?: string;
  role: string;
  status: string;
  source?: "MANAGER" | "SIZE_LINK";
  sizeCollectedAt?: string;
  createdAt: string;
}

export type TeamMemberInput = Partial<Pick<ApiTeamMember, "name" | "email" | "phone" | "jerseyNumber" | "position" | "shirtSize" | "chestSize" | "waistSize" | "role">>;

export const fetchTeams = (auth: string) => request<ApiTeam[]>("/teams", { auth });
export const createTeam = (auth: string, body: { name: string; type: string; sport?: string; primaryColour?: string; secondaryColour?: string }) =>
  request<ApiTeam>("/teams", { method: "POST", body, auth });
export const updateTeam = (auth: string, id: string, body: Partial<Pick<ApiTeam, "name" | "type" | "sport" | "description" | "primaryColour" | "secondaryColour" | "status">>) =>
  request<ApiTeam>(`/teams/${encodeURIComponent(id)}`, { method: "PUT", body, auth });
export const fetchTeamMembers = (auth: string, id: string) =>
  request<ApiTeamMember[]>(`/teams/${encodeURIComponent(id)}/members`, { auth });
export const addTeamMember = (auth: string, id: string, body: TeamMemberInput) =>
  request<ApiTeamMember>(`/teams/${encodeURIComponent(id)}/members`, { method: "POST", body, auth });
export const updateTeamMember = (auth: string, id: string, memberId: string, body: TeamMemberInput) =>
  request<ApiTeamMember>(`/teams/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, { method: "PUT", body, auth });
export const removeTeamMember = (auth: string, id: string, memberId: string) =>
  request<unknown>(`/teams/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, { method: "DELETE", auth });
export const createSizeLink = (auth: string, id: string) =>
  request<{ link: string; token: string; expiresAt: string }>(`/teams/${encodeURIComponent(id)}/size-link`, { method: "POST", auth });

export interface ApiSizeCollection {
  teamName: string;
  sport?: string;
  primaryColour?: string;
  secondaryColour?: string;
  logoUrl?: string | null;
  expiresAt: string;
  takenJerseyNumbers: string[];
  sizes: string[];
}

export const fetchSizeCollection = (token: string) =>
  request<ApiSizeCollection>(`/size-collection/${encodeURIComponent(token)}`);
export const submitSizeCollection = (
  token: string,
  body: { name: string; email?: string; jerseyNumber?: string; position?: string; shirtSize: string; chestSize?: string; waistSize?: string },
) => request<{ name: string; jerseyNumber?: string; shirtSize: string }>(`/size-collection/${encodeURIComponent(token)}`, { method: "POST", body });

// ---------- Admin ----------

export interface ApiAdminOverview {
  orders: {
    orders: number;
    paidOrders: number;
    pendingPayment: number;
    revenue: number;
    revenueLast30Days: number;
    testModeOrders: number;
    byStatus: Record<string, number>;
  };
  customers: number;
  staff: number;
  teams: number;
  enquiries: number;
  newEnquiries: number;
  subscribers: number;
  payments: { mode: "live" | "test" | "unavailable"; provider: string; webhookConfigured: boolean; message: string };
  coupons: Array<{ code: string; percent: number }>;
  generatedAt: string;
}

export interface ApiAdminCustomer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  orderCount: number;
  totalSpent: number;
}

export interface ApiAdminProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  basePrice: number;
  stockStatus: string;
  active: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface ApiEnquiry {
  id: string;
  kind: EnquiryKind;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  organisation?: string;
  role?: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM";
  createdAt: string;
  notes?: string;
  handledBy?: string;
}

export interface ApiSubscriber {
  email: string;
  status: "SUBSCRIBED" | "UNSUBSCRIBED";
  source?: string;
  subscribedAt: string;
}

export const fetchAdminOverview = (auth: string) => request<ApiAdminOverview>("/admin/overview", { auth });
export const fetchAdminOrders = (auth: string, q = "") =>
  request<ApiOrder[]>(`/admin/orders${q ? `?q=${encodeURIComponent(q)}` : ""}`, { auth });
export const updateAdminOrderStatus = (auth: string, id: string, status: string, note?: string) =>
  request<ApiOrder>(`/orders/${encodeURIComponent(id)}/status`, { method: "POST", body: { status, note }, auth });
export const fetchAdminCustomers = (auth: string) => request<ApiAdminCustomer[]>("/admin/customers", { auth });
export const setAdminUserRole = (auth: string, id: string, role: string) =>
  request<ApiAdminCustomer>(`/admin/users/${encodeURIComponent(id)}/role`, { method: "PUT", body: { role }, auth });
export const fetchAdminProducts = (auth: string) => request<ApiAdminProduct[]>("/admin/products", { auth });
export const setAdminInventory = (auth: string, id: string, body: { stockStatus?: string; active?: boolean }) =>
  request<ApiAdminProduct>(`/admin/products/${encodeURIComponent(id)}/inventory`, { method: "PUT", body, auth });
export const fetchAdminEnquiries = (auth: string) => request<ApiEnquiry[]>("/admin/enquiries", { auth });
export const updateAdminEnquiry = (auth: string, id: string, body: { status?: string; notes?: string }) =>
  request<ApiEnquiry>(`/admin/enquiries/${encodeURIComponent(id)}`, { method: "PUT", body, auth });
export const fetchAdminSubscribers = (auth: string) => request<ApiSubscriber[]>("/admin/subscribers", { auth });
export const fetchAdminTeams = (auth: string) => request<Array<ApiTeam & { memberCount: number }>>("/admin/teams", { auth });

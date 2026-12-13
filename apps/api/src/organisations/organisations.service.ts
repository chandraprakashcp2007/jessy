import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { PersistentMap } from "../persistence/store";

/** One durable document holds the organisations state; uploaded PO files are stored separately. */
const orgState = new PersistentMap<PersistedState>("organisations_state");
const orgDocuments = new PersistentMap<{ mimeType: string; base64: string }>("organisation_documents");

// The workspace has no PostgreSQL instance, so quotations and purchase orders are
// stored in a JSON file under apps/api/.data. The file survives process restarts.
// Swap this store for Prisma when DATABASE_URL is configured.

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  type: string;
  description?: string;
  registrationNumber?: string;
  gstNumber?: string;
  verified: boolean;
  verificationStatus: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  primaryEmail?: string;
  primaryPhone?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganisationMember {
  id: string;
  organisationId: string;
  userId: string;
  role: string;
  status: string;
  joinedAt: string;
}

export interface OrderLine {
  productId?: string;
  productName: string;
  quantity: number;
  sizes?: string;
  colour?: string;
  customisation?: string;
}

export interface Quotation {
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
  validUntil?: string;
  deliveryDate?: string;
  items: number;
  itemLines: OrderLine[];
  requestedAmount: number;
  requestedByEmail?: string;
  submissionId?: string;
  requestedAt: string;
  updatedAt: string;
}

export interface PurchaseOrderDocument {
  name: string;
  mimeType: string;
  bytes: number;
  uploadedAt: string;
  /** File name inside the server uploads folder. */
  storedName: string;
}

export interface PurchaseOrder {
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
  itemLines: OrderLine[];
  total: number;
  deliveryDate?: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  notes?: string;
  document?: PurchaseOrderDocument;
  submissionId?: string;
  requestedByEmail?: string;
  createdAt: string;
  updatedAt: string;
}

interface PersistedState {
  version: 1;
  organisations: Organisation[];
  members: OrganisationMember[];
  quotations: Quotation[];
  purchaseOrders: PurchaseOrder[];
  quotationCounter: number;
  poCounter: number;
}

const EMPTY_STATE: PersistedState = {
  version: 1,
  organisations: [],
  members: [],
  quotations: [],
  purchaseOrders: [],
  quotationCounter: 0,
  poCounter: 0,
};

const QUOTATION_STATUSES = ["SUBMITTED", "REVIEWING", "APPROVED", "REJECTED", "EXPIRED"];
const PO_STATUSES = ["SUBMITTED", "ACKNOWLEDGED", "CONFIRMED", "PRODUCTION", "COMPLETED", "CANCELLED"];
const DOCUMENT_TYPES = ["application/pdf", "image/png", "image/jpeg"];
const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

@Injectable()
export class OrganisationsService implements OnModuleInit {
  private organisations = new Map<string, Organisation>();
  private membersByOrg = new Map<string, OrganisationMember[]>();
  private quotationRecords = new Map<string, Quotation>();
  private purchaseOrderRecords = new Map<string, PurchaseOrder>();
  private quotationCounter = 0;
  private poCounter = 0;

  /** Legacy JSON file from earlier builds; read once to migrate into the database. */
  private get legacyFile(): string {
    const dir = process.env["DATA_DIR"] || join(process.cwd(), ".data");
    return join(dir, "organisations.json");
  }

  onModuleInit() {
    this.load();
    // Sample organisations are for development only.
    if (this.organisations.size === 0 && process.env["NODE_ENV"] !== "production") this.seed();
  }

  private load() {
    try {
      let raw: Partial<PersistedState> | undefined = orgState.get("state");
      if (!raw && existsSync(this.legacyFile)) {
        raw = JSON.parse(readFileSync(this.legacyFile, "utf8")) as Partial<PersistedState>;
      }
      if (!raw) return;
      for (const org of raw.organisations ?? []) this.organisations.set(org.id, org);
      for (const member of raw.members ?? []) {
        this.membersByOrg.set(member.organisationId, [...(this.membersByOrg.get(member.organisationId) ?? []), member]);
      }
      for (const quotation of raw.quotations ?? []) this.quotationRecords.set(quotation.id, quotation);
      for (const po of raw.purchaseOrders ?? []) this.purchaseOrderRecords.set(po.id, po);
      this.quotationCounter = raw.quotationCounter ?? 0;
      this.poCounter = raw.poCounter ?? 0;
    } catch (error) {
      // A corrupt file must not stop the API. Keep the in-memory state empty.
      console.error("Could not read the organisations data file:", error);
    }
  }

  private persist() {
    const state: PersistedState = {
      version: 1,
      organisations: Array.from(this.organisations.values()),
      members: Array.from(this.membersByOrg.values()).flat(),
      quotations: Array.from(this.quotationRecords.values()),
      purchaseOrders: Array.from(this.purchaseOrderRecords.values()),
      quotationCounter: this.quotationCounter,
      poCounter: this.poCounter,
    };
    orgState.set("state", state);
  }

  private seed() {
    const now = new Date().toISOString();
    const seeds: Array<Omit<Organisation, "id" | "slug" | "createdAt" | "updatedAt"> & { id: string }> = [
      {
        id: "org_deo_school",
        name: "DEO Central School",
        type: "SCHOOL",
        verified: true,
        verificationStatus: "VERIFIED",
        primaryEmail: "principal@deo-school.in",
        primaryPhone: "+91 98765 43210",
        city: "Pune",
        state: "Maharashtra",
        country: "India",
        status: "ACTIVE",
      },
      {
        id: "org_metros_club",
        name: "Metros Cricket Club",
        type: "CLUB",
        verified: false,
        verificationStatus: "NONE",
        primaryEmail: "captain@metroscc.in",
        primaryPhone: "+91 98765 43211",
        city: "Mumbai",
        state: "Maharashtra",
        country: "India",
        status: "ACTIVE",
      },
    ];
    for (const seed of seeds) {
      const org: Organisation = {
        ...seed,
        slug: this.slugify(seed.name),
        logoUrl: null,
        coverUrl: null,
        createdAt: now,
        updatedAt: now,
      };
      this.organisations.set(org.id, org);
      this.membersByOrg.set(org.id, [
        { id: `om_${org.id}`, organisationId: org.id, userId: "usr_customer", role: "OWNER", status: "ACTIVE", joinedAt: now },
      ]);
    }
    this.persist();
  }

  // ── access ────────────────────────────────────────────────────────────────
  /** Active membership of the user in the organisation, if any. */
  membership(organisationId: string, userId: string) {
    return (this.membersByOrg.get(organisationId) ?? []).find((m) => m.userId === userId && m.status === "ACTIVE");
  }

  /**
   * Resolves an organisation the actor may see: a member, or staff. Others get 404,
   * so organisation ids cannot be probed.
   */
  accessible(idOrSlug: string, actor: { id: string; staff?: boolean }) {
    const org =
      this.organisations.get(idOrSlug) ?? Array.from(this.organisations.values()).find((o) => o.slug === idOrSlug);
    if (!org || !(actor.staff || this.membership(org.id, actor.id))) {
      throw new NotFoundException("Organisation not found.");
    }
    return org;
  }

  /** Owners and admins of the organisation (or staff) may change it. */
  manageable(id: string, actor: { id: string; staff?: boolean }) {
    const org = this.accessible(id, actor);
    const role = this.membership(org.id, actor.id)?.role;
    if (!actor.staff && role !== "OWNER" && role !== "ADMIN") {
      throw new ForbiddenException("Only an owner or admin of this organisation can change it.");
    }
    return org;
  }

  async list(userId: string, options?: { status?: string }, staff = false) {
    const items = Array.from(this.organisations.values()).filter((o) => staff || this.membership(o.id, userId));
    const filtered = options?.status ? items.filter((o) => o.status === options.status) : items;
    return { data: filtered, meta: { total: filtered.length } };
  }

  async create(userId: string, input: {
    name: string;
    type: string;
    description?: string;
    registrationNumber?: string;
    gstNumber?: string;
    primaryEmail?: string;
    primaryPhone?: string;
    city?: string;
    state?: string;
    pincode?: string;
  }) {
    if (!input.name || input.name.trim().length < 2) {
      throw new BadRequestException("Organisation name is required.");
    }
    const slug = this.slugify(input.name);
    if (Array.from(this.organisations.values()).some((o) => o.slug === slug)) {
      throw new BadRequestException("An organisation with this name already exists.");
    }
    const id = `org_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const org: Organisation = {
      id,
      name: input.name.trim(),
      slug,
      type: input.type,
      description: input.description,
      registrationNumber: input.registrationNumber,
      gstNumber: input.gstNumber,
      verified: false,
      verificationStatus: "NONE",
      logoUrl: null,
      coverUrl: null,
      primaryEmail: input.primaryEmail,
      primaryPhone: input.primaryPhone,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      country: "India",
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    this.organisations.set(id, org);
    this.membersByOrg.set(id, [{ id: `om_${Date.now()}`, organisationId: id, userId, role: "OWNER", status: "ACTIVE", joinedAt: now }]);
    this.persist();
    return { success: true, data: org, message: "Organisation created." };
  }

  async findOne(idOrSlug: string) {
    const byId = this.organisations.get(idOrSlug);
    if (byId) return { data: byId };
    const bySlug = Array.from(this.organisations.values()).find((o) => o.slug === idOrSlug);
    if (!bySlug) throw new NotFoundException("Organisation not found.");
    return { data: bySlug };
  }

  async update(id: string, input: Partial<Organisation>) {
    const org = this.organisations.get(id);
    if (!org) throw new NotFoundException("Organisation not found.");
    // Only descriptive fields are client-writable. Verification, status, slug and ids are not.
    const EDITABLE = ["name", "description", "registrationNumber", "gstNumber", "primaryEmail", "primaryPhone", "city", "state", "pincode"] as const;
    for (const key of EDITABLE) {
      const value = (input as Record<string, unknown>)[key];
      if (value === undefined) continue;
      if (value !== null && typeof value !== "string") throw new BadRequestException(`${key} must be text.`);
      const text = typeof value === "string" ? value.trim().slice(0, key === "description" ? 1000 : 160) : undefined;
      if (key === "name") {
        if (!text || text.length < 2) throw new BadRequestException("Organisation name is required.");
        org.name = text;
      } else {
        (org as unknown as Record<string, unknown>)[key] = text || undefined;
      }
    }
    org.updatedAt = new Date().toISOString();
    this.organisations.set(id, org);
    this.persist();
    return { success: true, data: org };
  }

  async addMember(organisationId: string, userId: string, role: string = "MEMBER") {
    const org = this.organisations.get(organisationId);
    if (!org) throw new NotFoundException("Organisation not found.");
    const members = this.membersByOrg.get(organisationId) ?? [];
    const existing = members.find((m) => m.userId === userId);
    if (existing) {
      existing.role = role;
      existing.status = "ACTIVE";
      this.membersByOrg.set(organisationId, members);
      this.persist();
      return { success: true, data: existing, message: "Member updated." };
    }
    const member: OrganisationMember = {
      id: `om_${Date.now()}`,
      organisationId,
      userId,
      role,
      status: "ACTIVE",
      joinedAt: new Date().toISOString(),
    };
    members.push(member);
    this.membersByOrg.set(organisationId, members);
    this.persist();
    return { success: true, data: member, message: "Member added." };
  }

  async quotations(organisationId: string) {
    const rows = Array.from(this.quotationRecords.values())
      .filter((q) => q.organisationId === organisationId)
      .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    return { data: rows, meta: { total: rows.length } };
  }

  async createQuotation(organisationId: string, input: {
    name: string;
    description?: string;
    items?: number;
    itemLines?: OrderLine[];
    requestedAmount?: number;
    requestedByEmail?: string;
    validUntil?: string;
    deliveryDate?: string;
    companyName?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    submissionId?: string;
  }) {
    const org = this.organisations.get(organisationId);
    if (!org) throw new NotFoundException("Organisation not found.");

    if (input.submissionId) {
      const existing = Array.from(this.quotationRecords.values()).find((q) => q.submissionId === input.submissionId);
      if (existing) {
        return { success: true, duplicate: true, data: existing, message: "This quotation request was already submitted." };
      }
    }

    this.requireText(input.name, "Quotation title", 2);
    this.requireText(input.companyName || org.name, "Company name", 2);
    this.requireText(input.contactName, "Contact name", 2);
    this.requireText(input.contactEmail, "Contact email", 5);
    this.requireText(input.contactPhone, "Contact phone", 7);
    this.requireText(input.description, "Customisation requirements", 3);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((input.contactEmail ?? "").trim())) {
      throw new BadRequestException("Enter a valid contact email address.");
    }
    if (!/^[+0-9 ()-]{7,20}$/.test((input.contactPhone ?? "").trim())) {
      throw new BadRequestException("Enter a valid contact phone number.");
    }
    const lines = this.normaliseLines(input.itemLines, "quotation");
    const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (input.items != null && Number(input.items) !== totalItems) {
      throw new BadRequestException("The item count does not match the product lines.");
    }
    if (totalItems < 1) throw new BadRequestException("Add at least one jersey product with a quantity.");

    const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    this.quotationCounter += 1;
    const quotation: Quotation = {
      id,
      referenceNumber: this.reference("QTN", this.quotationCounter),
      organisationId,
      companyName: (input.companyName || org.name).trim(),
      contactName: input.contactName!.trim(),
      contactEmail: input.contactEmail!.trim(),
      contactPhone: input.contactPhone!.trim(),
      name: input.name.trim(),
      description: input.description?.trim(),
      status: "SUBMITTED",
      validUntil: input.validUntil,
      deliveryDate: input.deliveryDate,
      items: totalItems,
      itemLines: lines,
      requestedAmount: Math.max(0, Number(input.requestedAmount) || 0),
      requestedByEmail: input.requestedByEmail,
      submissionId: input.submissionId,
      requestedAt: now,
      updatedAt: now,
    };
    this.quotationRecords.set(id, quotation);
    this.persist();
    return { success: true, data: quotation, message: "Quotation request submitted." };
  }

  async purchaseOrders(organisationId: string) {
    const rows = Array.from(this.purchaseOrderRecords.values())
      .filter((po) => po.organisationId === organisationId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { data: rows, meta: { total: rows.length } };
  }

  async createPurchaseOrder(organisationId: string, input: {
    quotationId?: string;
    poNumber?: string;
    poDate?: string;
    name?: string;
    items?: number;
    itemLines?: OrderLine[];
    total?: number;
    status?: string;
    companyName?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    deliveryDate?: string;
    deliveryAddress?: string;
    deliveryInstructions?: string;
    notes?: string;
    documentDataUrl?: string;
    documentName?: string;
    documentType?: string;
    submissionId?: string;
    requestedByEmail?: string;
  }) {
    const org = this.organisations.get(organisationId);
    if (!org) throw new NotFoundException("Organisation not found.");

    if (input.submissionId) {
      const existing = Array.from(this.purchaseOrderRecords.values()).find((po) => po.submissionId === input.submissionId);
      if (existing) {
        return { success: true, duplicate: true, data: existing, message: "This purchase order was already submitted." };
      }
    }

    this.requireText(input.poNumber, "Purchase order number", 2);
    this.requireText(input.companyName || org.name, "Company name", 2);
    this.requireText(input.contactName, "Contact name", 2);
    this.requireText(input.contactEmail, "Contact email", 5);
    this.requireText(input.contactPhone, "Contact phone", 7);
    this.requireText(input.deliveryAddress, "Delivery address", 5);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((input.contactEmail ?? "").trim())) {
      throw new BadRequestException("Enter a valid contact email address.");
    }
    if (!/^[+0-9 ()-]{7,20}$/.test((input.contactPhone ?? "").trim())) {
      throw new BadRequestException("Enter a valid contact phone number.");
    }
    const lines = this.normaliseLines(input.itemLines, "purchase order");
    const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (totalItems < 1) throw new BadRequestException("Add at least one jersey product with a quantity.");

    const poNumber = input.poNumber!.trim();
    const duplicateNumber = Array.from(this.purchaseOrderRecords.values()).find(
      (po) => po.organisationId === organisationId && po.poNumber.toLowerCase() === poNumber.toLowerCase()
    );
    if (duplicateNumber) {
      throw new BadRequestException(`Purchase order ${poNumber} has already been submitted.`);
    }

    const id = `po_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let document: PurchaseOrderDocument | undefined;
    if (input.documentDataUrl) {
      const mimeType = (input.documentType || "application/pdf").toLowerCase();
      if (!DOCUMENT_TYPES.includes(mimeType)) {
        throw new BadRequestException("Upload a PDF, PNG or JPEG purchase order document.");
      }
      const base64 = input.documentDataUrl.replace(/^data:[^;]+;base64,/, "");
      const bytes = Math.floor((base64.length * 3) / 4);
      if (bytes > MAX_DOCUMENT_BYTES) {
        throw new BadRequestException("The purchase order document must be 4 MB or smaller.");
      }
      // The declared type is client-controlled: check the file's real signature too.
      const head = Buffer.from(base64.slice(0, 16), "base64");
      const matches =
        (mimeType === "application/pdf" && head.subarray(0, 4).toString("latin1") === "%PDF") ||
        (mimeType === "image/png" && head.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) ||
        (mimeType === "image/jpeg" && head.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])));
      if (!matches) {
        throw new BadRequestException("The file does not look like the PDF, PNG or JPEG it claims to be.");
      }
      const storedName = this.saveDocument(id, base64, mimeType);
      document = {
        name: (input.documentName || "purchase-order").slice(0, 120),
        mimeType,
        bytes,
        uploadedAt: new Date().toISOString(),
        storedName,
      };
    }
    const now = new Date().toISOString();
    this.poCounter += 1;
    const po: PurchaseOrder = {
      id,
      referenceNumber: this.reference("SPZ-PO", this.poCounter),
      organisationId,
      companyName: (input.companyName || org.name).trim(),
      contactName: input.contactName!.trim(),
      contactEmail: input.contactEmail!.trim(),
      contactPhone: input.contactPhone!.trim(),
      poNumber,
      poDate: input.poDate,
      status: PO_STATUSES.includes(input.status ?? "") ? input.status! : "SUBMITTED",
      items: totalItems,
      itemLines: lines,
      total: Math.max(0, Number(input.total) || 0),
      deliveryDate: input.deliveryDate,
      deliveryAddress: input.deliveryAddress?.trim(),
      deliveryInstructions: input.deliveryInstructions,
      notes: input.notes,
      document,
      submissionId: input.submissionId,
      requestedByEmail: input.requestedByEmail,
      createdAt: now,
      updatedAt: now,
    };
    this.purchaseOrderRecords.set(id, po);
    this.persist();
    return { success: true, data: po, message: "Purchase order submitted." };
  }

  async adminQuotations() {
    const rows = Array.from(this.quotationRecords.values()).sort(
      (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
    );
    return { data: rows, meta: { total: rows.length } };
  }

  async adminPurchaseOrders() {
    const rows = Array.from(this.purchaseOrderRecords.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { data: rows, meta: { total: rows.length } };
  }

  async setQuotationStatus(id: string, status: string) {
    if (!QUOTATION_STATUSES.includes(status)) throw new BadRequestException("Unknown quotation status.");
    const quotation = this.quotationRecords.get(id);
    if (!quotation) throw new NotFoundException("Quotation not found.");
    quotation.status = status;
    quotation.updatedAt = new Date().toISOString();
    this.quotationRecords.set(id, quotation);
    this.persist();
    return { success: true, data: quotation };
  }

  async setPurchaseOrderStatus(id: string, status: string) {
    if (!PO_STATUSES.includes(status)) throw new BadRequestException("Unknown purchase order status.");
    const po = this.purchaseOrderRecords.get(id);
    if (!po) throw new NotFoundException("Purchase order not found.");
    po.status = status;
    po.updatedAt = new Date().toISOString();
    this.purchaseOrderRecords.set(id, po);
    this.persist();
    return { success: true, data: po };
  }

  documentContent(id: string): { buffer: Buffer; name: string; mimeType: string } | null {
    const po = this.purchaseOrderRecords.get(id);
    if (!po?.document?.storedName) return null;
    let stored = orgDocuments.get(po.document.storedName);
    if (!stored) {
      // Files uploaded by earlier builds were written to DATA_DIR/uploads.
      const legacy = join(process.env["DATA_DIR"] || join(process.cwd(), ".data"), "uploads", po.document.storedName);
      if (!existsSync(legacy)) return null;
      stored = { mimeType: po.document.mimeType ?? "application/octet-stream", base64: readFileSync(legacy).toString("base64") };
    }
    return { buffer: Buffer.from(stored.base64, "base64"), name: po.document.name, mimeType: stored.mimeType };
  }

  private saveDocument(id: string, base64: string, mimeType: string): string {
    const extension = mimeType === "application/pdf" ? "pdf" : mimeType === "image/png" ? "png" : "jpg";
    const storedName = `${id}.${extension}`;
    orgDocuments.set(storedName, { mimeType, base64 });
    return storedName;
  }

  private reference(prefix: string, counter: number): string {
    return `${prefix}-${new Date().getFullYear()}-${String(counter).padStart(4, "0")}`;
  }

  private requireText(value: string | undefined, label: string, minLength: number) {
    if (!value || value.trim().length < minLength) {
      throw new BadRequestException(`${label} is required.`);
    }
  }

  private normaliseLines(lines: OrderLine[] | undefined, label: string): OrderLine[] {
    if (!Array.isArray(lines) || lines.length === 0) {
      throw new BadRequestException(`Add at least one product line to the ${label}.`);
    }
    return lines.map((line, index) => {
      const productName = (line.productName ?? "").trim();
      const quantity = Math.floor(Number(line.quantity));
      if (productName.length < 2) throw new BadRequestException(`Product name is required on line ${index + 1}.`);
      if (!Number.isFinite(quantity) || quantity < 1 || quantity > 10000) {
        throw new BadRequestException(`Enter a valid quantity on line ${index + 1}.`);
      }
      return {
        productId: line.productId,
        productName,
        quantity,
        sizes: line.sizes?.trim(),
        colour: line.colour?.trim(),
        customisation: line.customisation?.trim(),
      };
    });
  }

  private slugify(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  }
}

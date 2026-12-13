"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Plus, Users, ShoppingBag, FileText, Quote, CheckCircle, Truck, ChevronRight, Shield, Layers, Trash2, Upload } from "lucide-react";
import { Button, Input, Select, Badge, Card, Alert, EmptyState, formatPrice } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchOrganisations,
  registerOrganisation,
  fetchQuotations,
  createQuotationRequest,
  fetchPurchaseOrders,
  createPurchaseOrderRequest,
  fetchProducts,
} from "@/lib/api-client";
import type { ApiOrganisation, ApiProduct, ApiOrderLine, ApiQuotation, ApiPurchaseOrder } from "@/lib/api-client";

interface Organisation {
  id: string;
  name: string;
  type: string;
  verified: boolean;
  teams: number;
  orders: number;
}

const ORGANISATION_TYPES = [
  { value: "SCHOOL", label: "School" },
  { value: "COLLEGE", label: "College" },
  { value: "ACADEMY", label: "Sports Academy" },
  { value: "CLUB", label: "Sports Club" },
  { value: "CORPORATE", label: "Corporate Team" },
  { value: "GOVT_BODY", label: "Government Body" },
  { value: "OTHER", label: "Other" },
];

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-lime text-navy",
  REVIEWING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  EXPIRED: "bg-grey text-charcoal",
  ACKNOWLEDGED: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-navy text-white",
  PRODUCTION: "bg-navy text-white",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

function statusLabel(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN");
}

function newSubmissionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

interface LineDraft {
  productId: string;
  productName: string;
  quantity: number;
  sizes: string;
  colour: string;
  customisation: string;
}

function blankLine(): LineDraft {
  return { productId: "", productName: "", quantity: 10, sizes: "", colour: "", customisation: "" };
}

interface QuotationDraft {
  organisationId: string;
  name: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryDate: string;
  description: string;
  lines: LineDraft[];
}

interface PurchaseOrderDraft {
  organisationId: string;
  poNumber: string;
  poDate: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryDate: string;
  deliveryAddress: string;
  deliveryInstructions: string;
  lines: LineDraft[];
}

interface DocumentDraft {
  name: string;
  mimeType: string;
  dataUrl: string;
  bytes: number;
}

const emptyQuotation = (organisationId = ""): QuotationDraft => ({
  organisationId,
  name: "",
  companyName: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  deliveryDate: "",
  description: "",
  lines: [blankLine()],
});

const emptyPurchaseOrder = (organisationId = ""): PurchaseOrderDraft => ({
  organisationId,
  poNumber: "",
  poDate: new Date().toISOString().slice(0, 10),
  companyName: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  deliveryDate: "",
  deliveryAddress: "",
  deliveryInstructions: "",
  lines: [blankLine()],
});

export function ForOrganisationsPage() {
  const { token, user } = useAuth();
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [quotations, setQuotations] = useState<ApiQuotation[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ApiPurchaseOrder[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [products, setProducts] = useState<ApiProduct[]>([]);

  const [showRegister, setShowRegister] = useState(false);
  const [registerStep, setRegisterStep] = useState(1);
  const [contactName, setContactName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("SCHOOL");
  const [orgEmail, setOrgEmail] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const [quotationOpen, setQuotationOpen] = useState(false);
  const [quotationDraft, setQuotationDraft] = useState<QuotationDraft>(emptyQuotation());
  const [quotationError, setQuotationError] = useState<string | null>(null);
  const [quotationSubmitting, setQuotationSubmitting] = useState(false);
  const [quotationSuccess, setQuotationSuccess] = useState<ApiQuotation | null>(null);

  const [poOpen, setPoOpen] = useState(false);
  const [poDraft, setPoDraft] = useState<PurchaseOrderDraft>(emptyPurchaseOrder());
  const [poDocument, setPoDocument] = useState<DocumentDraft | null>(null);
  const [poError, setPoError] = useState<string | null>(null);
  const [poSubmitting, setPoSubmitting] = useState(false);
  const [poSuccess, setPoSuccess] = useState<ApiPurchaseOrder | null>(null);

  const selectedOrg = organisations.find((o) => o.id === selectedOrgId) ?? null;

  const loadOrganisations = useCallback(async () => {
    if (!token) {
      setOrganisations([]);
      setQuotations([]);
      setPurchaseOrders([]);
      setLoading(false);
      return;
    }
    try {
      const rows = await fetchOrganisations(token);
      const mapped: Organisation[] = rows.map((org: ApiOrganisation) => ({
        id: org.id,
        name: org.name,
        type: org.type,
        verified: org.verified,
        teams: 0,
        orders: 0,
      }));
      setOrganisations(mapped);
      setSelectedOrgId((current) => current ?? mapped[0]?.id ?? null);
      setPageError(null);
    } catch (error) {
      setPageError((error as Error).message || "Could not load organisations.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadRequests = useCallback(
    async (organisationId: string) => {
      if (!token) return;
      try {
        const [quotationRows, poRows] = await Promise.all([
          fetchQuotations(token, organisationId),
          fetchPurchaseOrders(token, organisationId),
        ]);
        setQuotations(quotationRows);
        setPurchaseOrders(poRows);
      } catch (error) {
        setPageError((error as Error).message || "Could not load quotation and purchase order history.");
      }
    },
    [token]
  );

  useEffect(() => {
    void loadOrganisations();
  }, [loadOrganisations]);

  useEffect(() => {
    if (selectedOrgId) void loadRequests(selectedOrgId);
  }, [selectedOrgId, loadRequests]);

  useEffect(() => {
    fetchProducts({ pageSize: 100 })
      .then((result) => setProducts(result.data))
      .catch(() => setProducts([]));
  }, []);

  const handleRegister = async () => {
    if (!token) {
      setRegisterError("Sign in before you register an organisation.");
      return;
    }
    if (!orgName.trim() || !orgEmail.trim()) return;
    setRegistering(true);
    setRegisterError(null);
    try {
      const created = await registerOrganisation(token, {
        name: orgName.trim(),
        type: orgType,
        primaryEmail: orgEmail.trim(),
        primaryPhone: orgPhone.trim() || undefined,
        registrationNumber: regNumber.trim() || undefined,
      });
      await loadOrganisations();
      setSelectedOrgId(created.id);
      setShowRegister(false);
      setContactName("");
      setOrgName("");
      setOrgEmail("");
      setOrgPhone("");
      setRegNumber("");
      setRegisterStep(1);
    } catch (error) {
      setRegisterError((error as Error).message || "Could not register the organisation.");
    } finally {
      setRegistering(false);
    }
  };

  const openQuotation = () => {
    const orgId = selectedOrgId ?? organisations[0]?.id ?? "";
    const org = organisations.find((o) => o.id === orgId);
    setQuotationDraft({
      ...emptyQuotation(orgId),
      companyName: org?.name ?? "",
      contactName: user?.displayName ?? "",
      contactEmail: user?.email ?? "",
    });
    setQuotationError(null);
    setQuotationSuccess(null);
    setQuotationOpen(true);
  };

  const openPurchaseOrder = () => {
    const orgId = selectedOrgId ?? organisations[0]?.id ?? "";
    const org = organisations.find((o) => o.id === orgId);
    setPoDraft({
      ...emptyPurchaseOrder(orgId),
      companyName: org?.name ?? "",
      contactName: user?.displayName ?? "",
      contactEmail: user?.email ?? "",
    });
    setPoDocument(null);
    setPoError(null);
    setPoSuccess(null);
    setPoOpen(true);
  };

  const selectProduct = (index: number, productId: string, kind: "quotation" | "po") => {
    const product = products.find((p) => p.id === productId || p.slug === productId);
    const update = (lines: LineDraft[]) =>
      lines.map((line, i) =>
        i === index
          ? {
              ...line,
              productId: product?.id ?? "",
              productName: product?.name ?? "",
              colour: product?.colours[0]?.name ?? "",
            }
          : line
      );
    if (kind === "quotation") setQuotationDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
    else setPoDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
  };

  const updateLine = (index: number, patch: Partial<LineDraft>, kind: "quotation" | "po") => {
    const update = (lines: LineDraft[]) => lines.map((line, i) => (i === index ? { ...line, ...patch } : line));
    if (kind === "quotation") setQuotationDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
    else setPoDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
  };

  const addLine = (kind: "quotation" | "po") => {
    if (kind === "quotation") setQuotationDraft((draft) => ({ ...draft, lines: [...draft.lines, blankLine()] }));
    else setPoDraft((draft) => ({ ...draft, lines: [...draft.lines, blankLine()] }));
  };

  const removeLine = (index: number, kind: "quotation" | "po") => {
    const update = (lines: LineDraft[]) => (lines.length === 1 ? lines : lines.filter((_, i) => i !== index));
    if (kind === "quotation") setQuotationDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
    else setPoDraft((draft) => ({ ...draft, lines: update(draft.lines) }));
  };

  const toApiLines = (lines: LineDraft[]): ApiOrderLine[] =>
    lines
      .filter((line) => line.productName.trim() && line.quantity > 0)
      .map((line) => ({
        productId: line.productId,
        productName: line.productName.trim(),
        quantity: Number(line.quantity),
        sizes: line.sizes.trim() || undefined,
        colour: line.colour.trim() || undefined,
        customisation: line.customisation.trim() || undefined,
      }));

  const submitQuotation = async () => {
    if (!token) {
      setQuotationError("Sign in to submit a quotation request.");
      return;
    }
    if (!quotationDraft.organisationId) {
      setQuotationError("Select or register an organisation first.");
      return;
    }
    if (!quotationDraft.name.trim()) return setQuotationError("Enter a requirement title.");
    if (!quotationDraft.contactName.trim()) return setQuotationError("Enter a contact name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(quotationDraft.contactEmail.trim())) {
      return setQuotationError("Enter a valid contact email address.");
    }
    if (!/^[+0-9 ()-]{7,20}$/.test(quotationDraft.contactPhone.trim())) {
      return setQuotationError("Enter a valid contact phone number.");
    }
    const lines = toApiLines(quotationDraft.lines);
    if (lines.length === 0) return setQuotationError("Add at least one jersey product with a quantity.");
    if (!quotationDraft.description.trim()) {
      return setQuotationError("Describe the customisation requirements.");
    }

    setQuotationSubmitting(true);
    setQuotationError(null);
    try {
      const created = await createQuotationRequest(token, quotationDraft.organisationId, {
        name: quotationDraft.name.trim(),
        companyName: quotationDraft.companyName.trim() || selectedOrg?.name || "Organisation",
        contactName: quotationDraft.contactName.trim(),
        contactEmail: quotationDraft.contactEmail.trim(),
        contactPhone: quotationDraft.contactPhone.trim(),
        description: quotationDraft.description.trim(),
        deliveryDate: quotationDraft.deliveryDate || undefined,
        itemLines: lines,
        submissionId: newSubmissionId(),
      });
      setQuotationSuccess(created);
      setSelectedOrgId(quotationDraft.organisationId);
      await loadRequests(quotationDraft.organisationId);
    } catch (error) {
      setQuotationError((error as Error).message || "Could not submit the quotation request.");
    } finally {
      setQuotationSubmitting(false);
    }
  };

  const handleDocument = (file: File | undefined) => {
    if (!file) {
      setPoDocument(null);
      return;
    }
    const allowed = ["application/pdf", "image/png", "image/jpeg"];
    if (!allowed.includes(file.type)) {
      setPoDocument(null);
      setPoError("Upload a PDF, PNG or JPEG purchase order document.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setPoDocument(null);
      setPoError("The purchase order document must be 4 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPoError(null);
      setPoDocument({
        name: file.name,
        mimeType: file.type,
        bytes: file.size,
        dataUrl: String(reader.result),
      });
    };
    reader.onerror = () => setPoError("Could not read the selected file.");
    reader.readAsDataURL(file);
  };

  const submitPurchaseOrder = async () => {
    if (!token) {
      setPoError("Sign in to submit a purchase order.");
      return;
    }
    if (!poDraft.organisationId) return setPoError("Select or register an organisation first.");
    if (!poDraft.poNumber.trim()) return setPoError("Enter the purchase order number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(poDraft.contactEmail.trim())) {
      return setPoError("Enter a valid contact email address.");
    }
    if (!/^[+0-9 ()-]{7,20}$/.test(poDraft.contactPhone.trim())) {
      return setPoError("Enter a valid contact phone number.");
    }
    if (!poDraft.contactName.trim()) return setPoError("Enter a contact name.");
    if (!poDraft.deliveryAddress.trim()) return setPoError("Enter the delivery address.");
    const lines = toApiLines(poDraft.lines);
    if (lines.length === 0) return setPoError("Add at least one jersey product with a quantity.");

    setPoSubmitting(true);
    setPoError(null);
    try {
      const created = await createPurchaseOrderRequest(token, poDraft.organisationId, {
        poNumber: poDraft.poNumber.trim(),
        poDate: poDraft.poDate || undefined,
        companyName: poDraft.companyName.trim() || selectedOrg?.name || "Organisation",
        contactName: poDraft.contactName.trim(),
        contactEmail: poDraft.contactEmail.trim(),
        contactPhone: poDraft.contactPhone.trim(),
        deliveryDate: poDraft.deliveryDate || undefined,
        deliveryAddress: poDraft.deliveryAddress.trim(),
        deliveryInstructions: poDraft.deliveryInstructions.trim() || undefined,
        itemLines: lines,
        documentDataUrl: poDocument?.dataUrl,
        documentName: poDocument?.name,
        documentType: poDocument?.mimeType,
        submissionId: newSubmissionId(),
      });
      setPoSuccess(created);
      setSelectedOrgId(poDraft.organisationId);
      await loadRequests(poDraft.organisationId);
    } catch (error) {
      setPoError((error as Error).message || "Could not submit the purchase order.");
    } finally {
      setPoSubmitting(false);
    }
  };

  const totalItemCount = (lines: LineDraft[]) => lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0);

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant="lime">For Organisations</Badge>
            <h1 className="mt-3 text-3xl font-bold text-navy">Organisation hub</h1>
            <p className="mt-2 text-steel max-w-xl">
              Schools, colleges, academies, clubs, and corporate teams can manage multiple squads,
              request quotations, approve purchase orders, and track bulk orders with invoices.
            </p>
          </div>
          <Button variant="primary" leftIcon={<Building2 size={16} />} onClick={() => setShowRegister(true)}>
            Register Organisation
          </Button>
        </div>

        {!token && (
          <Alert variant="info" className="mt-6" title="Sign in to manage organisations">
            Sign in to register an organisation, request a quotation, or submit a purchase order.
            <Link href="/account" className="ml-1 font-medium underline">Go to sign in</Link>
          </Alert>
        )}

        {pageError && (
          <Alert variant="error" className="mt-6" title="Could not load organisation data">
            {pageError}
          </Alert>
        )}

        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          {/* Organisation list */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold text-navy">Your organisations</h2>
            {loading ? (
              <p className="text-sm text-steel">Loading organisations…</p>
            ) : organisations.length === 0 ? (
              <EmptyState
                icon={<Building2 size={32} />}
                title="No organisations yet"
                description="Register your organisation to start managing teams and bulk orders."
                action={<Button variant="primary" leftIcon={<Plus size={14} />} onClick={() => setShowRegister(true)}>Register</Button>}
              />
            ) : (
              organisations.map((org) => (
                <Card key={org.id} hover className="p-4" onClick={() => setSelectedOrgId(org.id)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy/5 text-navy">
                        <Building2 size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-navy">{org.name}</h3>
                          {org.verified && <Shield size={14} className="text-lime" />}
                        </div>
                        <p className="mt-0.5 text-sm text-steel">
                          {org.type.replace("_", " ")} · {org.teams} team{org.teams !== 1 ? "s" : ""} · {org.orders} order{org.orders !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-steel" />
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5 lg:sticky lg:top-24">
            {selectedOrg && (
              <Card className="p-4">
                <h3 className="font-semibold text-navy text-sm">{selectedOrg.name}</h3>
                <p className="text-xs text-steel capitalize">{selectedOrg.type.replace("_", " ")}</p>
                <div className="mt-4 space-y-2">
                  <button className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><Layers size={14} />Teams</span>
                    <span className="text-navy font-medium">{selectedOrg.teams}</span>
                  </button>
                  <button className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><ShoppingBag size={14} />Bulk orders</span>
                    <span className="text-navy font-medium">{selectedOrg.orders}</span>
                  </button>
                  <button onClick={openQuotation} className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><Quote size={14} />Quotations</span>
                    <span className="text-navy font-medium">{quotations.length}</span>
                  </button>
                  <button onClick={openPurchaseOrder} className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><FileText size={14} />Purchase orders</span>
                    <span className="text-navy font-medium">{purchaseOrders.length}</span>
                  </button>
                  <button className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><FileText size={14} />Invoices</span>
                    <span className="text-navy font-medium">{purchaseOrders.filter((p) => p.status === "COMPLETED").length}</span>
                  </button>
                  <button className="w-full flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2.5 text-sm text-charcoal hover:bg-grey transition-colors">
                    <span className="flex items-center gap-2"><Users size={14} />Members</span>
                    <span className="text-navy font-medium">4</span>
                  </button>
                </div>
                <Button variant="secondary" fullWidth className="mt-4 gap-2">
                  <Users size={14} />
                  Manage members
                </Button>
              </Card>
            )}

            {!selectedOrg && (
              <Card className="p-4 text-center">
                <Building2 size={28} className="mx-auto text-navy/30 mb-2" />
                <p className="text-sm font-medium text-navy">Select an organisation</p>
                <p className="mt-1 text-xs text-steel">Choose an organisation to view its teams and orders.</p>
              </Card>
            )}

            {/* Quotations summary */}
            <Card className="p-4">
              <h3 className="text-sm font-semibold text-navy mb-3">Recent quotations</h3>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {quotations.length === 0 ? (
                  <p className="text-xs text-steel">No quotations yet.</p>
                ) : (
                  quotations.map((q) => (
                    <div key={q.id} className="flex items-center justify-between rounded-lg bg-grey/5 px-3 py-2 text-xs">
                      <span className="truncate font-medium text-charcoal">{q.referenceNumber}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-steel">{formatDate(q.requestedAt)}</span>
                        <Badge variant="outline" className={STATUS_STYLES[q.status] ?? "bg-grey text-charcoal"}>
                          {statusLabel(q.status)}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Quotations & POs */}
        <section className="mt-10 grid lg:grid-cols-2 gap-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-navy flex items-center gap-2"><Quote size={18} />Quotations</h2>
              <Button variant="secondary" size="sm" leftIcon={<Plus size={14} />} onClick={openQuotation}>New quotation request</Button>
            </div>
            {quotations.length === 0 ? (
              <EmptyState icon={<Quote size={24} />} title="No quotations" description="Request a quotation when you are ready to place a bulk order." />
            ) : (
              <div className="space-y-2">
                {quotations.map((q) => (
                  <div key={q.id} className="flex items-center justify-between rounded-xl bg-grey/5 px-4 py-3">
                    <div>
                      <p className="font-medium text-charcoal text-sm">{q.name}</p>
                      <p className="text-xs text-steel">{q.referenceNumber} · {q.items} item{q.items !== 1 ? "s" : ""} · requested {formatDate(q.requestedAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-navy">{q.requestedAmount > 0 ? formatPrice(q.requestedAmount) : "To be priced"}</span>
                      <Badge variant="outline" className={STATUS_STYLES[q.status] ?? "bg-grey text-charcoal"}>
                        {statusLabel(q.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-navy flex items-center gap-2"><FileText size={18} />Purchase Orders</h2>
              <Button variant="secondary" size="sm" leftIcon={<Plus size={14} />} onClick={openPurchaseOrder}>New purchase order</Button>
            </div>
            {purchaseOrders.length === 0 ? (
              <EmptyState icon={<FileText size={24} />} title="No purchase orders" description="Convert approved quotations into purchase orders to start production." />
            ) : (
              <div className="space-y-2">
                {purchaseOrders.map((po) => (
                  <div key={po.id} className="flex items-center justify-between rounded-xl bg-grey/5 px-4 py-3">
                    <div>
                      <p className="font-medium text-charcoal text-sm">{po.poNumber}</p>
                      <p className="text-xs text-steel">{po.referenceNumber} · {po.items} item{po.items !== 1 ? "s" : ""}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-navy">{po.total > 0 ? formatPrice(po.total) : "As quoted"}</span>
                      <Badge variant="outline" className={STATUS_STYLES[po.status] ?? "bg-grey text-charcoal"}>
                        {statusLabel(po.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* Approval flow info */}
        <section className="mt-10 border-t border-grey/20 pt-8">
          <h2 className="text-lg font-semibold text-navy mb-4">How B2B ordering works</h2>
          <div className="grid sm:grid-cols-4 gap-4">
            {[
              { icon: Quote, title: "Request quotation", desc: "Tell us what you need. We send a priced quotation." },
              { icon: CheckCircle, title: "Approve quotation", desc: "Review pricing and approve the quotation." },
              { icon: FileText, title: "Raise purchase order", desc: "Convert to a purchase order with your terms." },
              { icon: Truck, title: "Track production", desc: "Follow from design validation to dispatch." },
            ].map((step) => (
              <div key={step.title} className="text-center p-4 rounded-xl bg-grey/5 border border-grey/20">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-navy/5 text-navy">
                  <step.icon size={18} />
                </div>
                <h3 className="text-sm font-semibold text-navy">{step.title}</h3>
                <p className="mt-1 text-xs text-steel text-balance">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Registration modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy">Register Organisation</h2>
              <button onClick={() => setShowRegister(false)} className="text-steel hover:text-charcoal">
                <span className="sr-only">Close</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex gap-2 mb-4 text-xs font-medium text-steel">
              {["About you", "Organisation details", "Review"].map((s, i) => (
                <span key={s} className={`flex items-center gap-1 ${registerStep === i + 1 ? "text-navy" : ""}`}>
                  <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${registerStep === i + 1 ? "bg-navy text-white" : "bg-grey"}`}>
                    {i + 1}
                  </span>
                  {s}
                  {i < 2 && <ChevronRight size={12} />}
                </span>
              ))}
            </div>
            <div className="space-y-4">
              {registerStep === 1 && (
                <>
                  <Input label="Your name" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Organisation contact name" fullWidth />
                  <Input label="Contact email" type="email" value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} placeholder="you@organisation.in" fullWidth />
                  <Input label="Contact phone" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} placeholder="+91 98765 43210" fullWidth />
                </>
              )}
              {registerStep === 2 && (
                <>
                  <Input label="Organisation name" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. DEO Central School" fullWidth />
                  <Select label="Organisation type" value={orgType} onChange={(e) => setOrgType(e.target.value)} options={ORGANISATION_TYPES} />
                  <Input label="Registration number" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} placeholder="Optional" fullWidth />
                </>
              )}
              {registerStep === 3 && (
                <>
                  <p className="text-sm text-charcoal">Confirm the following details.</p>
                  <div className="rounded-xl bg-grey/5 p-4 text-sm space-y-1">
                    <p><span className="text-steel">Contact:</span> {contactName || "—"}</p>
                    <p><span className="text-steel">Email:</span> {orgEmail || "—"}</p>
                    <p><span className="text-steel">Phone:</span> {orgPhone || "—"}</p>
                    <p><span className="text-steel">Organisation:</span> {orgName || "—"}</p>
                    <p><span className="text-steel">Type:</span> {orgType.replace("_", " ")}</p>
                  </div>
                </>
              )}
            </div>
            {registerError && (
              <Alert variant="error" className="mt-4" title="Registration failed">{registerError}</Alert>
            )}
            <div className="flex gap-3 mt-6">
              {registerStep > 1 && <Button variant="secondary" fullWidth onClick={() => setRegisterStep((s) => s - 1)}>Back</Button>}
              {registerStep < 3 ? (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => setRegisterStep((s) => s + 1)}
                  disabled={(registerStep === 1 && (!contactName.trim() || !orgEmail.trim())) || (registerStep === 2 && !orgName.trim())}
                >
                  Continue
                </Button>
              ) : (
                <Button variant="primary" fullWidth leftIcon={<CheckCircle size={14} />} onClick={handleRegister} isLoading={registering} disabled={!orgName.trim() || !orgEmail.trim()}>
                  Register
                </Button>
              )}
              {registerStep < 3 && registerStep > 1 && <div className="w-14" />}
            </div>
          </Card>
        </div>
      )}

      {/* Quotation modal */}
      {quotationOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy">Request Quotation</h2>
              <button onClick={() => setQuotationOpen(false)} className="text-steel hover:text-charcoal">
                <span className="sr-only">Close</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {quotationSuccess ? (
              <div className="space-y-4">
                <Alert variant="success" title="Quotation request submitted">
                  Your reference number is <strong>{quotationSuccess.referenceNumber}</strong>. Our sales team will contact you at {quotationSuccess.contactEmail}.
                </Alert>
                <div className="rounded-xl bg-grey/5 p-4 text-sm space-y-1">
                  <p><span className="text-steel">Title:</span> {quotationSuccess.name}</p>
                  <p><span className="text-steel">Organisation:</span> {quotationSuccess.companyName}</p>
                  <p><span className="text-steel">Items:</span> {quotationSuccess.items}</p>
                  <p><span className="text-steel">Status:</span> {statusLabel(quotationSuccess.status)}</p>
                </div>
                <Button variant="primary" fullWidth onClick={() => setQuotationOpen(false)}>Close</Button>
              </div>
            ) : (
              <>
                {!token && (
                  <Alert variant="warning" className="mb-4" title="Sign in required">
                    <Link href="/account" className="underline">Sign in</Link> to submit this quotation request.
                  </Alert>
                )}
                <div className="space-y-4">
                  <Select
                    label="Organisation"
                    value={quotationDraft.organisationId}
                    onChange={(e) => {
                      const orgId = e.target.value;
                      const org = organisations.find((o) => o.id === orgId);
                      setQuotationDraft((draft) => ({ ...draft, organisationId: orgId, companyName: org?.name ?? draft.companyName }));
                    }}
                    options={organisations.length ? organisations.map((o) => ({ value: o.id, label: o.name })) : [{ value: "", label: "Register an organisation first" }]}
                  />
                  <Input label="Requirement title *" value={quotationDraft.name} onChange={(e) => setQuotationDraft((d) => ({ ...d, name: e.target.value }))} placeholder="e.g. U16 Cricket Jersey Bundle" fullWidth />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Contact name *" value={quotationDraft.contactName} onChange={(e) => setQuotationDraft((d) => ({ ...d, contactName: e.target.value }))} fullWidth />
                    <Input label="Company / team name *" value={quotationDraft.companyName} onChange={(e) => setQuotationDraft((d) => ({ ...d, companyName: e.target.value }))} fullWidth />
                    <Input label="Contact email *" type="email" value={quotationDraft.contactEmail} onChange={(e) => setQuotationDraft((d) => ({ ...d, contactEmail: e.target.value }))} fullWidth />
                    <Input label="Contact phone *" value={quotationDraft.contactPhone} onChange={(e) => setQuotationDraft((d) => ({ ...d, contactPhone: e.target.value }))} placeholder="+91 98765 43210" fullWidth />
                    <Input label="Required by" type="date" value={quotationDraft.deliveryDate} onChange={(e) => setQuotationDraft((d) => ({ ...d, deliveryDate: e.target.value }))} fullWidth />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-charcoal">Jersey products *</p>
                      <Button variant="ghost" size="sm" leftIcon={<Plus size={14} />} onClick={() => addLine("quotation")}>Add product</Button>
                    </div>
                    <div className="space-y-3">
                      {quotationDraft.lines.map((line, index) => (
                        <div key={index} className="rounded-xl border border-grey/30 p-3 space-y-3">
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <Select
                                value={line.productId}
                                onChange={(e) => selectProduct(index, e.target.value, "quotation")}
                                options={[{ value: "", label: "Select a product" }, ...products.map((p) => ({ value: p.id, label: p.name }))]}
                              />
                            </div>
                            <Input
                              type="number"
                              min={1}
                              value={line.quantity}
                              onChange={(e) => updateLine(index, { quantity: Number(e.target.value) }, "quotation")}
                              className="w-24"
                              aria-label="Quantity"
                            />
                            <button
                              type="button"
                              onClick={() => removeLine(index, "quotation")}
                              className="rounded-lg border border-grey/60 px-2 text-steel hover:text-red-600"
                              aria-label="Remove product line"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2">
                            <Input placeholder="Sizes, e.g. S, M, L, XL" value={line.sizes} onChange={(e) => updateLine(index, { sizes: e.target.value }, "quotation")} fullWidth />
                            <Input placeholder="Colour" value={line.colour} onChange={(e) => updateLine(index, { colour: e.target.value }, "quotation")} fullWidth />
                          </div>
                          <Input placeholder="Customisation: name, number, logo, sponsor" value={line.customisation} onChange={(e) => updateLine(index, { customisation: e.target.value }, "quotation")} fullWidth />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-steel">Total quantity: {totalItemCount(quotationDraft.lines)}</p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-charcoal">Customisation requirements and additional notes *</label>
                    <textarea
                      value={quotationDraft.description}
                      onChange={(e) => setQuotationDraft((d) => ({ ...d, description: e.target.value }))}
                      rows={3}
                      className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                      placeholder="Team colours, printing needs, delivery city, budget or other requirements"
                    />
                  </div>
                </div>

                {quotationError && <Alert variant="error" className="mt-4" title="Could not submit">{quotationError}</Alert>}

                <div className="flex gap-3 mt-6">
                  <Button variant="secondary" fullWidth onClick={() => setQuotationOpen(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth leftIcon={<Quote size={14} />} onClick={submitQuotation} isLoading={quotationSubmitting} disabled={quotationSubmitting || !token}>
                    Submit request
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* Purchase order modal */}
      {poOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy">Submit Purchase Order</h2>
              <button onClick={() => setPoOpen(false)} className="text-steel hover:text-charcoal">
                <span className="sr-only">Close</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {poSuccess ? (
              <div className="space-y-4">
                <Alert variant="success" title="Purchase order submitted">
                  Your order reference is <strong>{poSuccess.referenceNumber}</strong>. We received purchase order {poSuccess.poNumber}.
                </Alert>
                <div className="rounded-xl bg-grey/5 p-4 text-sm space-y-1">
                  <p><span className="text-steel">Organisation:</span> {poSuccess.companyName}</p>
                  <p><span className="text-steel">Items:</span> {poSuccess.items}</p>
                  <p><span className="text-steel">Delivery:</span> {poSuccess.deliveryAddress}</p>
                  <p><span className="text-steel">Document:</span> {poSuccess.document ? poSuccess.document.name : "Not uploaded"}</p>
                  <p><span className="text-steel">Status:</span> {statusLabel(poSuccess.status)}</p>
                </div>
                <Button variant="primary" fullWidth onClick={() => setPoOpen(false)}>Close</Button>
              </div>
            ) : (
              <>
                {!token && (
                  <Alert variant="warning" className="mb-4" title="Sign in required">
                    <Link href="/account" className="underline">Sign in</Link> to submit this purchase order.
                  </Alert>
                )}
                <div className="space-y-4">
                  <Select
                    label="Organisation"
                    value={poDraft.organisationId}
                    onChange={(e) => {
                      const orgId = e.target.value;
                      const org = organisations.find((o) => o.id === orgId);
                      setPoDraft((draft) => ({ ...draft, organisationId: orgId, companyName: org?.name ?? draft.companyName }));
                    }}
                    options={organisations.length ? organisations.map((o) => ({ value: o.id, label: o.name })) : [{ value: "", label: "Register an organisation first" }]}
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Purchase order number *" value={poDraft.poNumber} onChange={(e) => setPoDraft((d) => ({ ...d, poNumber: e.target.value }))} placeholder="e.g. DEO/PO/2026/21" fullWidth />
                    <Input label="Purchase order date" type="date" value={poDraft.poDate} onChange={(e) => setPoDraft((d) => ({ ...d, poDate: e.target.value }))} fullWidth />
                    <Input label="Company name *" value={poDraft.companyName} onChange={(e) => setPoDraft((d) => ({ ...d, companyName: e.target.value }))} fullWidth />
                    <Input label="Contact name *" value={poDraft.contactName} onChange={(e) => setPoDraft((d) => ({ ...d, contactName: e.target.value }))} fullWidth />
                    <Input label="Contact email *" type="email" value={poDraft.contactEmail} onChange={(e) => setPoDraft((d) => ({ ...d, contactEmail: e.target.value }))} fullWidth />
                    <Input label="Contact phone *" value={poDraft.contactPhone} onChange={(e) => setPoDraft((d) => ({ ...d, contactPhone: e.target.value }))} placeholder="+91 98765 43210" fullWidth />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-charcoal">Jersey products *</p>
                      <Button variant="ghost" size="sm" leftIcon={<Plus size={14} />} onClick={() => addLine("po")}>Add product</Button>
                    </div>
                    <div className="space-y-3">
                      {poDraft.lines.map((line, index) => (
                        <div key={index} className="rounded-xl border border-grey/30 p-3 space-y-3">
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <Select
                                value={line.productId}
                                onChange={(e) => selectProduct(index, e.target.value, "po")}
                                options={[{ value: "", label: "Select a product" }, ...products.map((p) => ({ value: p.id, label: p.name }))]}
                              />
                            </div>
                            <Input
                              type="number"
                              min={1}
                              value={line.quantity}
                              onChange={(e) => updateLine(index, { quantity: Number(e.target.value) }, "po")}
                              className="w-24"
                              aria-label="Quantity"
                            />
                            <button
                              type="button"
                              onClick={() => removeLine(index, "po")}
                              className="rounded-lg border border-grey/60 px-2 text-steel hover:text-red-600"
                              aria-label="Remove product line"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2">
                            <Input placeholder="Sizes, e.g. S, M, L, XL" value={line.sizes} onChange={(e) => updateLine(index, { sizes: e.target.value }, "po")} fullWidth />
                            <Input placeholder="Colour" value={line.colour} onChange={(e) => updateLine(index, { colour: e.target.value }, "po")} fullWidth />
                          </div>
                          <Input placeholder="Customisation: name, number, logo, sponsor" value={line.customisation} onChange={(e) => updateLine(index, { customisation: e.target.value }, "po")} fullWidth />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-steel">Total quantity: {totalItemCount(poDraft.lines)}</p>
                  </div>

                  <Input label="Required delivery date" type="date" value={poDraft.deliveryDate} onChange={(e) => setPoDraft((d) => ({ ...d, deliveryDate: e.target.value }))} fullWidth />
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-charcoal">Delivery address *</label>
                    <textarea
                      value={poDraft.deliveryAddress}
                      onChange={(e) => setPoDraft((d) => ({ ...d, deliveryAddress: e.target.value }))}
                      rows={2}
                      className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                      placeholder="School or office address with PIN code"
                    />
                  </div>
                  <Input label="Delivery instructions" value={poDraft.deliveryInstructions} onChange={(e) => setPoDraft((d) => ({ ...d, deliveryInstructions: e.target.value }))} placeholder="Optional" fullWidth />

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-charcoal">Purchase order document (PDF, PNG or JPEG, up to 4 MB)</label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-grey/60 px-4 py-3 text-sm text-steel hover:border-navy">
                      <Upload size={16} />
                      <span>{poDocument ? poDocument.name : "Choose a file"}</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                        className="sr-only"
                        onChange={(e) => handleDocument(e.target.files?.[0])}
                      />
                    </label>
                    {poDocument && (
                      <button type="button" onClick={() => setPoDocument(null)} className="mt-1 text-xs text-red-600 hover:underline">
                        Remove file
                      </button>
                    )}
                  </div>
                </div>

                {poError && <Alert variant="error" className="mt-4" title="Could not submit">{poError}</Alert>}

                <div className="flex gap-3 mt-6">
                  <Button variant="secondary" fullWidth onClick={() => setPoOpen(false)}>Cancel</Button>
                  <Button variant="primary" fullWidth leftIcon={<FileText size={14} />} onClick={submitPurchaseOrder} isLoading={poSubmitting} disabled={poSubmitting || !token}>
                    Submit purchase order
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </main>
  );
}

import { BadRequestException, Injectable } from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import { PersistentMap } from "../persistence/store";

export type EnquiryKind = "CONTACT" | "CAREERS" | "BULK" | "SUPPORT";
export type EnquiryStatus = "NEW" | "IN_PROGRESS" | "RESOLVED" | "SPAM";

export interface Enquiry {
  id: string;
  kind: EnquiryKind;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  organisation?: string;
  role?: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
  handledBy?: string;
  notes?: string;
}

export interface Subscriber {
  email: string;
  status: "SUBSCRIBED" | "UNSUBSCRIBED";
  source?: string;
  unsubscribeToken: string;
  subscribedAt: string;
  updatedAt: string;
}

const enquiries = new PersistentMap<Enquiry>("enquiries");
const subscribers = new PersistentMap<Subscriber>("newsletter_subscribers");

const KINDS = new Set<EnquiryKind>(["CONTACT", "CAREERS", "BULK", "SUPPORT"]);
const STATUSES = new Set<EnquiryStatus>(["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Untrusted request body. */
export interface EnquiryInput {
  kind?: unknown; name?: unknown; email?: unknown; phone?: unknown; subject?: unknown;
  message?: unknown; organisation?: unknown; role?: unknown; website?: unknown;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** Subscribers are keyed by a hash so the id column carries no plain email. */
const keyFor = (email: string) => createHash("sha256").update(email).digest("hex").slice(0, 40);

/**
 * Contact, careers and bulk enquiries plus newsletter sign-ups, stored durably for staff
 * to work through in the admin dashboard. No email is sent: no mail provider is configured.
 */
@Injectable()
export class EnquiriesService {
  create(input: EnquiryInput) {
    // Honeypot: real visitors never fill the hidden "website" field.
    if (text(input.website, 200)) return { success: true, data: { id: "received" }, message: "Thanks — we will reply soon." };
    const kind = (text(input.kind, 20).toUpperCase() || "CONTACT") as EnquiryKind;
    if (!KINDS.has(kind)) throw new BadRequestException("Unknown enquiry type.");
    const name = text(input.name, 100);
    const email = text(input.email, 160).toLowerCase();
    const message = text(input.message, 5000);
    if (name.length < 2) throw new BadRequestException("Please enter your name.");
    if (!EMAIL.test(email)) throw new BadRequestException("Please enter a valid email address.");
    if (message.length < 10) throw new BadRequestException("Please write a message of at least 10 characters.");
    const phone = text(input.phone, 20);
    if (phone && !/^[+\d][\d\s-]{6,18}$/.test(phone)) throw new BadRequestException("Please enter a valid phone number.");
    const now = new Date().toISOString();
    const enquiry: Enquiry = {
      id: `enq_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
      kind,
      name,
      email,
      phone: phone || undefined,
      subject: text(input.subject, 160) || undefined,
      message,
      organisation: text(input.organisation, 160) || undefined,
      role: text(input.role, 120) || undefined,
      status: "NEW",
      createdAt: now,
      updatedAt: now,
    };
    enquiries.set(enquiry.id, enquiry);
    return {
      success: true,
      data: { id: enquiry.id, createdAt: now },
      message: "Thanks — your message has been received. Our team replies within one working day.",
    };
  }

  list(filter: { status?: string; kind?: string } = {}) {
    const data = Array.from(enquiries.values())
      .filter((e) => !filter.status || e.status === filter.status)
      .filter((e) => !filter.kind || e.kind === filter.kind)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { data, meta: { total: data.length, new: data.filter((e) => e.status === "NEW").length } };
  }

  update(id: string, input: { status?: unknown; notes?: unknown }, by: string) {
    const enquiry = enquiries.get(id);
    if (!enquiry) return null;
    if (input.status !== undefined) {
      const status = String(input.status).toUpperCase() as EnquiryStatus;
      if (!STATUSES.has(status)) throw new BadRequestException("Unknown status.");
      enquiry.status = status;
    }
    if (input.notes !== undefined) enquiry.notes = text(input.notes, 2000) || undefined;
    enquiry.handledBy = by;
    enquiry.updatedAt = new Date().toISOString();
    enquiries.set(id, enquiry);
    return enquiry;
  }

  subscribe(emailInput: unknown, source?: unknown) {
    const email = text(emailInput, 160).toLowerCase();
    if (!EMAIL.test(email)) throw new BadRequestException("Please enter a valid email address.");
    const key = keyFor(email);
    const now = new Date().toISOString();
    const existing = subscribers.get(key);
    if (existing?.status === "SUBSCRIBED") {
      // Same answer either way, so the form cannot be used to test who is subscribed.
      return { success: true, message: "You're on the list." };
    }
    subscribers.set(key, {
      email,
      status: "SUBSCRIBED",
      source: text(source, 60) || undefined,
      unsubscribeToken: existing?.unsubscribeToken ?? randomBytes(18).toString("base64url"),
      subscribedAt: existing?.subscribedAt ?? now,
      updatedAt: now,
    });
    return { success: true, message: "You're on the list." };
  }

  unsubscribe(token: unknown) {
    const t = text(token, 64);
    for (const [key, sub] of subscribers.entries()) {
      if (t && sub.unsubscribeToken === t) {
        sub.status = "UNSUBSCRIBED";
        sub.updatedAt = new Date().toISOString();
        subscribers.set(key, sub);
        return { success: true, message: "You have been unsubscribed." };
      }
    }
    throw new BadRequestException("This unsubscribe link is not valid.");
  }

  subscribersList() {
    const data = Array.from(subscribers.values())
      .map(({ unsubscribeToken, ...rest }) => rest)
      .sort((a, b) => b.subscribedAt.localeCompare(a.subscribedAt));
    return { data, meta: { total: data.length, subscribed: data.filter((s) => s.status === "SUBSCRIBED").length } };
  }

  counts() {
    const all = Array.from(enquiries.values());
    return {
      enquiries: all.length,
      newEnquiries: all.filter((e) => e.status === "NEW").length,
      subscribers: Array.from(subscribers.values()).filter((s) => s.status === "SUBSCRIBED").length,
    };
  }
}

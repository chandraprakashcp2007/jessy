import { PersistentMap } from "../persistence/store";
import { Injectable } from "@nestjs/common";

// Users service — profile, addresses, preferences.
// In production, this uses Prisma User/Address. This stub keeps the API usable without a DB.

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string | null;
  language: string;
  status: string;
}

export interface Address {
  id: string;
  type: string;
  isDefault: boolean;
  firstName: string;
  lastName: string;
  companyName?: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone?: string;
}

const profiles = new PersistentMap<UserProfile>("profiles");
const addresses = new PersistentMap<Address[]>("addresses");

@Injectable()
export class UsersService {
  constructor() {
    profiles.set("usr_admin", {
      id: "usr_admin",
      email: "admin@spized.in",
      firstName: "Arjun",
      lastName: "Sharma",
      language: "en-IN",
      status: "ACTIVE",
    });
    profiles.set("usr_customer", {
      id: "usr_customer",
      email: "vijay@sportsclub.in",
      firstName: "Vijay",
      lastName: "Kumar",
      language: "en-IN",
      status: "ACTIVE",
    });

    // Demo customer addresses so the account and checkout screens start populated.
    addresses.set("usr_customer", [
      {
        id: "addr_demo_home",
        type: "HOME",
        isDefault: true,
        firstName: "Vijay",
        lastName: "Kumar",
        addressLine1: "12, Palm Grove Society",
        addressLine2: "Andheri West",
        landmark: "Near Metro Station",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400058",
        country: "India",
        phone: "9876543210",
      },
      {
        id: "addr_demo_club",
        type: "OTHER",
        isDefault: false,
        firstName: "Vijay",
        lastName: "Kumar",
        companyName: "Metros Cricket Club",
        addressLine1: "Metros Cricket Club, Cross Maidan",
        addressLine2: "Fort",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "India",
        phone: "9876543210",
      },
    ]);
  }

  async profile(userId: string) {
    const profile = profiles.get(userId);
    if (!profile) return null;
    return { data: profile };
  }

  async updateProfile(userId: string, input: Partial<UserProfile>) {
    const profile = profiles.get(userId);
    if (!profile) return null;
    Object.assign(profile, input);
    profiles.set(userId, profile);
    return { success: true, data: profile };
  }

  async addresses(userId: string) {
    return { data: addresses.get(userId) ?? [], meta: { total: (addresses.get(userId) ?? []).length } };
  }

  async addAddress(userId: string, input: Address) {
    const list = addresses.get(userId) ?? [];
    const addrId = `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const address: Address = { ...input, id: addrId, country: input.country || "India" };
    list.push(address);
    // If this is the first address, mark as default
    if (list.length === 1) address.isDefault = true;
    addresses.set(userId, list);
    return { success: true, data: address };
  }

  async updateAddress(userId: string, addressId: string, input: Partial<Address>) {
    const list = addresses.get(userId);
    if (!list) throw new Error("No addresses found");
    const address = list.find((a) => a.id === addressId);
    if (!address) throw new Error("Address not found");
    Object.assign(address, input);
    addresses.set(userId, list);
    return { success: true, data: address };
  }

  async setDefaultAddress(userId: string, addressId: string) {
    const list = addresses.get(userId);
    if (!list) throw new Error("No addresses found");
    list.forEach((a) => (a.isDefault = a.id === addressId));
    addresses.set(userId, list);
    return { success: true, data: list.find((a) => a.id === addressId) };
  }

  async deleteAddress(userId: string, addressId: string) {
    const list = addresses.get(userId);
    if (!list) throw new Error("No addresses found");
    const idx = list.findIndex((a) => a.id === addressId);
    if (idx === -1) throw new Error("Address not found");
    list.splice(idx, 1);
    if (list.length > 0) list[0].isDefault = true;
    addresses.set(userId, list);
    return { success: true, message: "Address deleted." };
  }

  async validatePinCode(pincode: string) {
    // Production: call a real delivery availability / India Post service.
    // This stub accepts well-formed 6-digit Indian PIN codes.
    if (!/^\d{6}$/.test(pincode)) {
      return { valid: false, message: "Invalid PIN code format." };
    }
    // Reserve real delivery checks for production; this stub returns available for demo.
    return { valid: true, message: "Delivery available for this PIN code (demo)." };
  }
}

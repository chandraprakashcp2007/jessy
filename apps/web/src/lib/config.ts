// Environment-driven configuration for the frontend.
// The backend proxy is served by this Next app at /api/proxy, so the browser never
// talks to the backend origin directly during development.

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const APP_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${process.env.PORT ? Number(process.env.PORT) : 3000}`;

export const BRANDS = {
  navy: "#101B2D",
  lime: "#C8F000",
  white: "#FFFFFF",
  lightGrey: "#F4F5F7",
  charcoal: "#242B35",
} as const;

export const DEMO_USER = {
  id: "usr_admin",
  email: "admin@spized.in",
  role: "SUPER_ADMIN",
  displayName: "Arjun Sharma",
};

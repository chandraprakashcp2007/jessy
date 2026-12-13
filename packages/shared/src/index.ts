// @spized/shared — shared types, constants, and utilities
// This package is shared between the Next.js web app and the NestJS API.

export const APP_NAME = "Spized India";
export const APP_TAGLINE = "Premium Custom Sportswear for Every Team";

// Brand colours
export const BRAND = {
  navy: "#101B2D",
  lime: "#C8F000",
  white: "#FFFFFF",
  lightGrey: "#F4F5F7",
  charcoal: "#242B35",
} as const;

// Supported languages
export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", name: "English" },
  { code: "hi-IN", name: "हिन्दी" },
  { code: "ta-IN", name: "தமிழ்" },
  { code: "te-IN", name: "తెలుగు" },
  { code: "ml-IN", name: "മലയാളം" },
  { code: "kn-IN", name: "ಕನ್ನಡ" },
] as const;

export const DEFAULT_LANGUAGE = "en-IN";

// Currency
export const CURRENCY = {
  code: "INR",
  symbol: "₹",
  thousandsSeparator: ",",
  decimalSeparator: ".",
} as const;

// Common HTTP status codes used across frontend and backend
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

// Design configuration default snapshot shape (used by 3D studio and orders)
export const DEFAULT_DESIGN_CONFIG = {
  jerseyType: "cricket",
  side: "front",
  baseColour: "#101B2D",
  accentColour: "#C8F000",
  pattern: "none",
  fabric: "standard",
  playerName: "",
  playerNumber: "",
  textColour: "#FFFFFF",
  fontFamily: "sans",
  logoUrl: null,
  logoPlacement: { x: 0.5, y: 0.3, scale: 1 },
  sponsorUrl: null,
  sponsorPlacement: { x: 0.5, y: 0.7, scale: 1 },
  sponsorName: "",
} as const;

export type DesignConfig = typeof DEFAULT_DESIGN_CONFIG;

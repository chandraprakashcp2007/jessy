// CONFIGURABLE PRICING RULES
// -----------------------------------------------------------------------------
// These are placeholder business rules for customisation surcharges, not an
// approved commercial price list. Replace the numbers below with the approved
// Spized India price list before launch; every cart price is derived from here,
// never from a client-submitted amount.
//
// Amounts are INR integers added on top of the catalogue base price.

export const CUSTOMISATION_PRICING = {
  /** Per-fabric surcharge over the garment base price. */
  fabric: {
    polyester: 0,
    "micro-polyester": 79,
    mesh: 99,
    "dry-fit": 49,
    sublimation: 99,
  } as Record<string, number>,
  /** Each uploaded logo or sponsor image. */
  logoUpload: 49,
  /** Each text element (team name, player name, sponsor text, custom text). */
  textElement: 29,
  /** Player name + number set applied to the back. */
  playerNumberSet: 99,
} as const;

/** Used only when a cart line references a product the catalogue cannot resolve. */
export const FALLBACK_BASE_PRICE = 1299;

export interface PriceBreakdownLine {
  label: string;
  amount: number;
}

export interface PricedDesign {
  unitPrice: number;
  breakdown: PriceBreakdownLine[];
}

interface DesignLike {
  fabric?: string;
  logos?: unknown[];
  texts?: Array<{ kind?: string; value?: string }>;
}

export function priceCustomisation(basePrice: number, design?: DesignLike | null): PricedDesign {
  const breakdown: PriceBreakdownLine[] = [{ label: "Garment base price", amount: basePrice }];
  if (!design) return { unitPrice: basePrice, breakdown };

  const fabricSurcharge = CUSTOMISATION_PRICING.fabric[design.fabric ?? "polyester"] ?? 0;
  if (fabricSurcharge > 0) {
    breakdown.push({ label: `Fabric: ${design.fabric}`, amount: fabricSurcharge });
  }

  const logos = Array.isArray(design.logos) ? design.logos.length : 0;
  if (logos > 0) {
    breakdown.push({ label: `Logos / images (${logos})`, amount: logos * CUSTOMISATION_PRICING.logoUpload });
  }

  const texts = Array.isArray(design.texts) ? design.texts.filter((t) => (t?.value ?? "").trim().length > 0) : [];
  if (texts.length > 0) {
    breakdown.push({
      label: `Text elements (${texts.length})`,
      amount: texts.length * CUSTOMISATION_PRICING.textElement,
    });
  }

  const hasPlayerNumber = texts.some((t) => t.kind === "number");
  if (hasPlayerNumber) {
    breakdown.push({ label: "Player name & number", amount: CUSTOMISATION_PRICING.playerNumberSet });
  }

  const unitPrice = breakdown.reduce((sum, line) => sum + line.amount, 0);
  return { unitPrice, breakdown };
}

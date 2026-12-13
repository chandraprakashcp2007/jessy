import { BadRequestException, Injectable } from "@nestjs/common";
import * as crypto from "crypto";
import { AiGatewayService, ProviderError } from "./ai-gateway.service";
import { ProviderStore } from "./provider.store";
import type { AiProviderRecord, DesignProperties, GeneratedPatternRecord } from "./ai.types";
import { renderKitArtwork, renderPatternSwatch, svgDataUri, type KitArtworkBrief } from "./kit-renderer";

/** Name shown in responses for artwork drawn by the local kit renderer. */
const KIT_ENGINE = "Spized Kit Engine";

// ----------------------------------------------------------------------
// Capability implementations.
//
// Every feature here goes through AiGatewayService.runWithFailover(), which
// tries the primary provider and then eligible backups, bounded by
// settings.maxAttempts. Providers are never called from the browser.
//
// Providers that can only make images (Pollinations) have no text endpoint, so
// the assistant and prompt-to-design fall back to a deterministic rules engine
// and say so (`source: "rules"`) instead of inventing an AI answer.
// ----------------------------------------------------------------------

export interface DesignConcept {
  id: string;
  title: string;
  description: string;
  colours: string[];
  pattern: string;
  imageUrl: string;
  prompt: string;
  provider: string;
  mode: "live" | "demo" | "local";
  /**
   * The same brief as a complete 3D-studio configuration, so "Apply to Studio"
   * opens the exact design (colours, pattern, gradient, team name, number and
   * garment cut) rather than only a couple of colours.
   */
  config: Record<string, unknown>;
}

export interface PatternConcept {
  id: string;
  name: string;
  category: GeneratedPatternRecord["category"];
  patternId: string;
  colours: string[];
  prompt: string;
  imageUrl: string;
  provider: string;
}

const PATTERN_LIBRARY: Array<{
  id: GeneratedPatternRecord["category"];
  studioPattern: string;
  label: string;
  description: string;
}> = [
  { id: "geometric", studioPattern: "geometric", label: "Geometric", description: "angular blocks and sharp intersecting shapes" },
  { id: "abstract", studioPattern: "abstract", label: "Abstract", description: "layered organic shapes with overlapping brush forms" },
  { id: "gradient", studioPattern: "gradient", label: "Gradient", description: "smooth all-over fade from one colour into another" },
  { id: "camouflage", studioPattern: "camouflage", label: "Camouflage", description: "irregular camouflage blotches across the fabric" },
  { id: "wave", studioPattern: "diagonal", label: "Wave", description: "flowing wave lines that sweep across the body" },
  { id: "stripes", studioPattern: "stripes", label: "Stripes", description: "classic vertical stripes in equal widths" },
  { id: "chevron", studioPattern: "chevron", label: "Chevron", description: "repeating chevron bands pointing upward" },
  { id: "hoops", studioPattern: "hoops", label: "Hoops", description: "horizontal hoops wrapping around the torso" },
];

const NAMED_COLOURS: Array<{ names: string[]; hex: string }> = [
  { names: ["navy", "midnight"], hex: "#101B2D" },
  { names: ["royal blue", "royal", "blue"], hex: "#2B6CB0" },
  { names: ["sky blue", "sky", "azure"], hex: "#63B3ED" },
  { names: ["green", "forest", "emerald"], hex: "#2F855A" },
  { names: ["lime", "neon", "volt"], hex: "#C8F000" },
  { names: ["gold", "yellow", "mustard"], hex: "#D69E2E" },
  { names: ["orange", "amber"], hex: "#ED8936" },
  { names: ["red", "crimson", "scarlet"], hex: "#E23A3A" },
  { names: ["maroon", "burgundy"], hex: "#7B1E28" },
  { names: ["purple", "violet"], hex: "#6B46C1" },
  { names: ["pink", "magenta"], hex: "#D53F8C" },
  { names: ["black", "charcoal", "dark"], hex: "#242B35" },
  { names: ["white", "ivory", "cream"], hex: "#FFFFFF" },
  { names: ["grey", "gray", "silver"], hex: "#9AA5B1" },
];

// Plain names for the palette hexes. Image models follow colour words far more
// reliably than hex codes, so the brief's colours are restated up front.
const COLOUR_LABELS: Record<string, string> = {
  "#101B2D": "navy",
  "#2B6CB0": "royal blue",
  "#63B3ED": "light blue",
  "#2F855A": "green",
  "#C8F000": "lime green",
  "#D69E2E": "gold",
  "#ED8936": "orange",
  "#E23A3A": "red",
  "#7B1E28": "maroon",
  "#6B46C1": "purple",
  "#D53F8C": "pink",
  "#242B35": "black",
  "#FFFFFF": "white",
  "#9AA5B1": "grey",
};

const SPORT_PATTERNS: Record<string, string> = {
  cricket: "stripes",
  football: "hoops",
  soccer: "hoops",
  basketball: "geometric",
  kabaddi: "chevron",
  volleyball: "hoops",
  badminton: "diagonal",
  "kho-kho": "stripes",
  hockey: "hoops",
  running: "gradient",
  cycling: "chevron",
  esports: "abstract",
};

// What the garment looks like for each sport, used to steer the image model
// toward a real jersey instead of a generic picture.
const SPORT_GARMENTS: Record<string, string> = {
  cricket: "short-sleeve cricket jersey with a polo collar and contrast trim",
  football: "short-sleeve football shirt with a ribbed crew neck",
  soccer: "short-sleeve football shirt with a ribbed crew neck",
  basketball: "sleeveless basketball jersey with a V-neck and armhole trim",
  kabaddi: "fitted kabaddi jersey with a crew neck and short sleeves",
  volleyball: "short-sleeve volleyball jersey with a crew neck",
  badminton: "short-sleeve badminton shirt with a crew neck",
  "kho-kho": "short-sleeve kho-kho jersey with a crew neck",
  hockey: "short-sleeve hockey jersey with a crew neck",
  running: "lightweight running singlet with side panels",
  cycling: "short-sleeve cycling jersey with a full-length front zip",
  esports: "esports team jersey with a crew neck and short sleeves",
};

const SPORT_COLOURS: Record<string, string[]> = {
  cricket: ["#F5F7FA", "#101B2D", "#C8F000"],
  football: ["#2F855A", "#FFFFFF", "#D69E2E"],
  soccer: ["#2F855A", "#FFFFFF", "#D69E2E"],
  basketball: ["#242B35", "#C8F000", "#FFFFFF"],
  kabaddi: ["#2B6CB0", "#FFFFFF", "#ED8936"],
  volleyball: ["#FFFFFF", "#2B6CB0", "#E23A3A"],
  badminton: ["#E23A3A", "#FFFFFF", "#242B35"],
  "kho-kho": ["#7B1E28", "#FFFFFF", "#D69E2E"],
  hockey: ["#2B6CB0", "#FFFFFF", "#101B2D"],
  running: ["#101B2D", "#C8F000", "#FFFFFF"],
  cycling: ["#ED8936", "#101B2D", "#FFFFFF"],
  esports: ["#101B2D", "#6B46C1", "#C8F000"],
};

function isLight(hex: string): boolean {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/** Colour hexes in the order they first appear in the brief. */
function coloursFromText(text: string): string[] {
  const found: Array<{ index: number; hex: string }> = [];
  for (const colour of NAMED_COLOURS) {
    for (const name of colour.names) {
      const index = text.indexOf(name);
      if (index !== -1) {
        found.push({ index, hex: colour.hex });
        break;
      }
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found.filter((c, i, all) => all.findIndex((x) => x.hex === c.hex) === i).map((c) => c.hex);
}

function colourFromText(text: string): string | null {
  return coloursFromText(text)[0] ?? null;
}

function sportFromText(text: string): string | undefined {
  return Object.keys(SPORT_PATTERNS).find((sport) => text.includes(sport));
}

@Injectable()
export class AiGenerationService {
  constructor(
    private readonly gateway: AiGatewayService,
    private readonly store: ProviderStore
  ) {}

  // ------------------------------------------------------------------
  // A. Jersey design generator
  // ------------------------------------------------------------------
  async generateDesigns(
    userId: string,
    prompt: string,
    referenceImage?: string
  ): Promise<{ concepts: DesignConcept[]; provider: string; referenceImageReceived: boolean }> {
    const clean = prompt.trim();
    if (clean.length < 10) {
      throw new BadRequestException("Please describe your design in at least 10 characters.");
    }
    this.assertQuota(userId, "image");

    // The kit artwork is drawn here from the brief itself — no image model, key,
    // quota, watermark or network call — so every prompt returns a costume.
    const count = this.variationCount();
    const concepts = Array.from({ length: count }, (_, i) => {
      const brief = this.kitBrief(clean, i);
      const title = this.titleFromPrompt(clean, i);
      return {
        id: this.store.newId("concept"),
        title,
        description: this.descriptionFromPrompt(clean, i),
        colours: brief.colours,
        pattern: brief.pattern,
        imageUrl: svgDataUri(renderKitArtwork(brief)),
        prompt: clean,
        provider: KIT_ENGINE,
        mode: "local" as const,
        config: this.studioConfigFromBrief(brief, title, sportFromText(clean.toLowerCase())),
      };
    });

    return {
      concepts,
      provider: KIT_ENGINE,
      referenceImageReceived: Boolean(referenceImage),
    };
  }

  // ------------------------------------------------------------------
  // B. Pattern generator + library
  // ------------------------------------------------------------------
  async generatePatterns(
    userId: string,
    input: { prompt?: string; category?: string; colours?: string[]; save?: boolean; name?: string }
  ): Promise<{ patterns: PatternConcept[]; provider: string; saved: GeneratedPatternRecord[] }> {
    this.assertQuota(userId, "image");

    const category = PATTERN_LIBRARY.find((p) => p.id === input.category) ?? PATTERN_LIBRARY[0];
    const colours = (input.colours ?? []).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 3);
    const palette = colours.length ? colours : this.paletteFromPrompt(input.prompt ?? category.label);
    const description = input.prompt?.trim() || `${category.label} pattern for a sports jersey`;

    // A flat, tileable fabric swatch drawn from the same pattern definitions the
    // kit artwork uses, so the library always matches what is printed.
    const result = svgDataUri(
      renderPatternSwatch({
        pattern: category.studioPattern,
        colours: palette,
        seed: this.patternSeed(description, palette),
      })
    );

    const pattern: PatternConcept = {
      id: this.store.newId("pattern"),
      name: input.name?.trim() || `${category.label} ${new Date().toLocaleDateString("en-IN")}`,
      category: category.id,
      patternId: category.studioPattern,
      colours: palette,
      prompt: description,
      imageUrl: result,
      provider: KIT_ENGINE,
    };

    const saved: GeneratedPatternRecord[] = [];
    if (input.save !== false) {
      const record: GeneratedPatternRecord = {
        id: pattern.id,
        name: pattern.name,
        prompt: pattern.prompt,
        category: pattern.category,
        patternId: pattern.patternId,
        colours: pattern.colours,
        imageUrl: pattern.imageUrl,
        createdBy: userId,
        createdAt: new Date().toISOString(),
      };
      this.store.savePattern(record);
      saved.push(record);
    }

    return { patterns: [pattern], provider: KIT_ENGINE, saved };
  }

  listPatterns(): GeneratedPatternRecord[] {
    return this.store.listPatterns();
  }

  deletePattern(id: string): { deleted: boolean } {
    return { deleted: this.store.removePattern(id) };
  }

  // ------------------------------------------------------------------
  // C. Design assistant
  // ------------------------------------------------------------------
  async assist(
    userId: string,
    input: { message: string; sport?: string; history?: Array<{ role: "user" | "assistant"; content: string }> }
  ): Promise<{ reply: string; source: "ai" | "rules"; provider?: string; suggestions: string[] }> {
    const message = input.message?.trim();
    if (!message) throw new BadRequestException("Ask the assistant a question first.");
    this.assertQuota(userId, "text");

    const candidates = this.gateway.candidateProviders("text");
    if (candidates.length > 0) {
      try {
        const { result, provider } = await this.gateway.runWithFailover(
          "text",
          "assistant",
          (p, key) => this.chat(p, key, input),
          userId
        );
        return { reply: result, source: "ai", provider: provider.name, suggestions: this.ruleSuggestions(message, input.sport) };
      } catch {
        // Fall through to the deterministic assistant below with an honest label.
      }
    }

    return {
      reply: this.ruleReply(message, input.sport),
      source: "rules",
      suggestions: this.ruleSuggestions(message, input.sport),
    };
  }

  // ------------------------------------------------------------------
  // D. Prompt-to-design (structured, editable properties)
  // ------------------------------------------------------------------
  async promptToDesign(
    userId: string,
    prompt: string
  ): Promise<{ properties: DesignProperties; explanation: string; source: "ai" | "rules"; provider?: string }> {
    const clean = prompt?.trim();
    if (!clean || clean.length < 6) {
      throw new BadRequestException("Describe the kit in at least 6 characters.");
    }

    const candidates = this.gateway.candidateProviders("text");
    if (candidates.length > 0) {
      try {
        const { result, provider } = await this.gateway.runWithFailover(
          "text",
          "prompt-to-design",
          (p, key) => this.structuredDesign(p, key, clean),
          userId
        );
        return {
          properties: result.properties,
          explanation: result.explanation,
          source: "ai",
          provider: provider.name,
        };
      } catch {
        // Fall through to the rules parser.
      }
    }

    const properties = this.rulesToDesignProperties(clean);
    return {
      properties,
      explanation:
        "Parsed with the local design rules because no text-capable provider is connected. " +
        "Every property is editable in the 3D studio.",
      source: "rules",
    };
  }

  /**
   * Turns a design brief into an image prompt for a sports jersey.
   *
   * The brief keeps the colours, pattern and mood the customer asked for; the
   * wrapper leads with the sport and the brief's colour words (models weight the
   * start of a prompt most strongly), then frames the render as a worn jersey in
   * a studio. Everything is phrased positively: the free model ignores negations.
   */
  private buildJerseyPrompt(brief: string, index: number): string {
    const text = brief.toLowerCase();
    const subject =
      brief
        .replace(/^\s*(please\s+)?(can you\s+)?(create|design|make|generate|draw|give me|i want|i need|build)\b/i, "")
        .replace(/\s+/g, " ")
        .replace(/^[\s,.:;-]+/, "")
        .trim() || brief;

    const sport = sportFromText(text);
    const namesGarment = /jersey|shirt|kit|singlet|uniform|tank/.test(text);
    const garment =
      (sport ? SPORT_GARMENTS[sport] : undefined) ??
      "short-sleeve sports jersey with a crew neck";
    const view = /\b(back|rear)\b/.test(text)
      ? "back view with a large number panel"
      : "front view";

    const colourWords = coloursFromText(text)
      .map((hex) => COLOUR_LABELS[hex])
      .filter((name): name is string => Boolean(name))
      .slice(0, 3);

    const parts = [
      `${colourWords.length ? `${colourWords.join(" and ")} ` : ""}${sport ? `${sport} ` : ""}jersey worn by an athlete`,
      "upper body, centred, plain light studio background, clean unprinted chest",
      subject,
      namesGarment ? "" : garment,
      `dye-sublimation sportswear fabric, crisp print detail, photorealistic product photography, ${view}`,
      index > 0 ? `alternative design concept ${index + 1}` : "",
    ].filter(Boolean);

    return parts.join(", ");
  }

  // ------------------------------------------------------------------
  // Provider adapters
  // ------------------------------------------------------------------
  private async renderImage(provider: AiProviderRecord, apiKey: string, prompt: string): Promise<string> {
    if (provider.protocol === "pollinations") {
      return this.pollinationsImage(provider, apiKey, prompt);
    }
    return this.openaiImage(provider, apiKey, prompt);
  }

  private async pollinationsImage(
    provider: AiProviderRecord,
    apiKey: string,
    prompt: string
  ): Promise<string> {
    const { width, height } = this.imageSize();
    const model = provider.defaultModel || "flux";

    // Two Pollinations endpoints: the keyless classic one throttles hard by IP
    // (one image at a time, 45s apart) and ignores keys, while
    // gen.pollinations.ai authenticates a (free) token and is not IP-tied.
    // Saving a key on this provider therefore switches the adapter, which keeps
    // live jersey generation dependable.
    const configuredGen = /gen\.pollinations\.ai/i.test(provider.baseUrl);
    const keyed = Boolean(apiKey) || configuredGen;
    const base = provider.baseUrl
      .replace(/\/(prompt|image)\/?$/, "")
      .replace(/\/+$/, "");
    const host = keyed && !configuredGen ? "https://gen.pollinations.ai" : base;
    const route = keyed ? "image" : "prompt";
    const url =
      `${host}/${route}/${encodeURIComponent(prompt)}` +
      `?width=${width}&height=${height}&nologo=true&model=${encodeURIComponent(model)}` +
      `&seed=${Math.floor(Math.random() * 1_000_000)}`;
    const headers: Record<string, string> = keyed && apiKey ? { Authorization: `Bearer ${apiKey}` } : {};

    // Classic free tier: one image per 45s per IP, and its "retry after" hint is
    // often shorter than the real window, so a rate-limited reply waits a full
    // window. A keyed request only backs off for the retry it is told. Both are
    // bounded, so a request can never retry forever.
    const deadline = Date.now() + (keyed ? 120000 : 240000);
    let attempt = await this.probeImage(url, headers);
    while (!attempt.ok && Date.now() < deadline) {
      const floor = keyed ? 5000 : 46000;
      const wait = Math.max(attempt.retryAfterMs + 2000, floor);
      if (Date.now() + wait > deadline) break;
      await new Promise((resolve) => setTimeout(resolve, wait));
      attempt = await this.probeImage(url, headers);
    }
    if (!attempt.ok) {
      throw new ProviderError(
        keyed
          ? `The image provider did not return an image (${attempt.reason}).`
          : "The free image service is saturated right now (it allows about one image every 45 seconds " +
              "per IP and is busy). Add a free Pollinations API key in Admin → AI Providers to make live " +
              "generation dependable, or try again in a minute.",
        "quota",
        429
      );
    }
    return url;
  }

  private async probeImage(
    url: string,
    headers: Record<string, string>
  ): Promise<{ ok: boolean; retryAfterMs: number; rateLimited: boolean; reason: string }> {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(90000) });
      const type = res.headers.get("content-type") ?? "";
      if (res.ok && type.startsWith("image/")) {
        await res.body?.cancel().catch(() => undefined);
        return { ok: true, retryAfterMs: 0, rateLimited: false, reason: "ok" };
      }
      const text = await res.text().catch(() => "");
      await res.body?.cancel().catch(() => undefined);
      const header = Number(res.headers.get("retry-after") ?? "");
      const body = /retry after (\d+)\s*s/i.exec(text);
      const retryAfterMs =
        Number.isFinite(header) && header > 0 ? header * 1000 : body ? Number(body[1]) * 1000 : 5000;
      return {
        ok: false,
        retryAfterMs,
        // 5xx means the service is at capacity, which is worth another attempt.
        rateLimited:
          res.status >= 500 ||
          res.status === 402 ||
          res.status === 429 ||
          /free limit|rate limit|quota|at its limit|queue full/i.test(text),
        reason: `${res.status}${text ? ` ${text.slice(0, 120)}` : ""}`,
      };
    } catch (err) {
      return {
        ok: false,
        retryAfterMs: 3000,
        rateLimited: false,
        reason: (err as Error).message || "network error",
      };
    }
  }

  private async openaiImage(provider: AiProviderRecord, apiKey: string, prompt: string): Promise<string> {
    const { width, height } = this.imageSize();
    const size = `${width}x${height}`;
    const model = provider.defaultModel || "gpt-image-2";
    const res = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(provider.protocol === "openai" ? 120000 : 60000),
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        size,
        // gpt-image-* rejects response_format; older models default to a URL.
        ...(/^gpt-image/i.test(model) ? {} : { response_format: "b64_json" }),
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const type = res.status === 401 || res.status === 403 ? "auth" : res.status === 429 ? "quota" : "config";
      throw new ProviderError(`${provider.name} returned ${res.status}. ${text.slice(0, 200)}`.trim(), type, res.status);
    }

    const json = (await res.json().catch(() => null)) as {
      data?: Array<{ url?: string; b64_json?: string }>;
    } | null;
    const image = json?.data?.[0];
    if (image?.url) return image.url;
    if (image?.b64_json) return `data:image/png;base64,${image.b64_json}`;
    throw new ProviderError(`${provider.name} returned no image.`, "unknown");
  }

  /** Picks a chat-capable model: provider defaults often point at an image model. */
  private textModelFor(provider: AiProviderRecord): string {
    const usable = provider.models.filter(
      (m) => !/image|dall-e|stable-diffusion|flux|sdxl/i.test(m) && /gpt|o1|o3|o4|llama|mistral|qwen|deepseek|gemini|claude|chat/i.test(m)
    );
    if (usable.length) return usable[0];
    if (!provider.defaultModel || /image|dall-e/i.test(provider.defaultModel)) {
      throw new ProviderError(
        `${provider.name} has no chat model configured for text requests.`,
        "config"
      );
    }
    return provider.defaultModel;
  }

  private async chat(
    provider: AiProviderRecord,
    apiKey: string,
    input: { message: string; sport?: string; history?: Array<{ role: "user" | "assistant"; content: string }> }
  ): Promise<string> {
    const model = this.textModelFor(provider);
    const system =
      "You are the design assistant for Spized India, a custom sportswear manufacturer. " +
      "Answer in at most 120 words. Give practical jersey design advice: colour combinations, " +
      "patterns suited to the sport, and concrete modifications. Never invent order or pricing data.";
    const messages = [
      { role: "system", content: system + (input.sport ? ` The sport is ${input.sport}.` : "") },
      ...(input.history ?? []).slice(-6),
      { role: "user", content: input.message },
    ];

    const res = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 320 }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const type = res.status === 401 || res.status === 403 ? "auth" : res.status === 429 ? "quota" : "config";
      throw new ProviderError(`${provider.name} returned ${res.status}. ${text.slice(0, 200)}`.trim(), type, res.status);
    }
    const json = (await res.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const reply = json?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new ProviderError(`${provider.name} returned an empty reply.`, "unknown");
    return reply;
  }

  private async structuredDesign(
    provider: AiProviderRecord,
    apiKey: string,
    prompt: string
  ): Promise<{ properties: DesignProperties; explanation: string }> {
    const model = this.textModelFor(provider);
    const instruction =
      "Convert the jersey brief into JSON only, no prose, with exactly these keys: " +
      "primaryColour, secondaryColour, accentColour (hex strings), patternType (one of " +
      "solid, stripes, pinstripe, hoops, diagonal, chevron, sash, dots, gradient, geometric, abstract, camouflage), " +
      "collarStyle (crew | v-neck | polo | collar-less), sleeveStyle (short | long | sleeveless | raglan), " +
      "frontDesign (short string), backDesign (short string), sport (string), " +
      "gradient ({enabled, from, to, direction: vertical|horizontal|diagonal}).";

    const res = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 500,
        messages: [
          { role: "system", content: instruction },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const type = res.status === 401 || res.status === 403 ? "auth" : res.status === 429 ? "quota" : "config";
      throw new ProviderError(`${provider.name} returned ${res.status}. ${text.slice(0, 200)}`.trim(), type, res.status);
    }
    const json = (await res.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const content = json?.choices?.[0]?.message?.content ?? "";
    const match = /\{[\s\S]*\}/.exec(content);
    if (!match) throw new ProviderError("The model did not return structured JSON.", "config");

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(match[0]) as Record<string, unknown>;
    } catch {
      throw new ProviderError("The model returned malformed JSON.", "config");
    }

    const properties = this.normaliseProperties(parsed, prompt, "ai");
    return {
      properties,
      explanation:
        "Structured by the connected AI provider. Every property can be edited in the 3D studio before saving.",
    };
  }

  // ------------------------------------------------------------------
  // Local rules engine (used when no text provider is connected)
  // ------------------------------------------------------------------
  private rulesToDesignProperties(prompt: string): DesignProperties {
    const text = prompt.toLowerCase();
    const sport = sportFromText(text);
    const palette = SPORT_COLOURS[sport ?? ""] ?? ["#101B2D", "#C8F000", "#FFFFFF"];
    const named = coloursFromText(text);
    const primary = named[0] ?? palette[0];
    const secondary = named[1] ?? palette[1];
    const accent = named[2] ?? palette[2];
    const pattern =
      Object.entries({
        geometric: ["geometric", "triangle", "block"],
        camouflage: ["camo", "camouflage", "military"],
        stripes: ["stripe", "stripe", "pinstripe"],
        hoops: ["hoop", "band"],
        chevron: ["chevron", "arrow"],
        gradient: ["gradient", "fade", "ombre"],
        wave: ["wave", "wavy", "curve"],
        abstract: ["abstract", "artistic"],
        sash: ["sash", "diagonal band"],
        dots: ["dot", "spot"],
        solid: ["solid", "plain", "minimal"],
      }).find(([, words]) => words.some((w) => text.includes(w)))?.[0] ??
      SPORT_PATTERNS[sport ?? ""] ??
      "stripes";

    return {
      primaryColour: primary.toUpperCase(),
      secondaryColour: secondary.toUpperCase(),
      accentColour: accent.toUpperCase(),
      patternType: pattern,
      collarStyle: /polo/.test(text) ? "polo" : /v-neck|v neck/.test(text) ? "v-neck" : "crew",
      sleeveStyle: /sleeveless|tank/.test(text)
        ? "sleeveless"
        : /long sleeve|full sleeve/.test(text)
          ? "long"
          : /raglan/.test(text)
            ? "raglan"
            : "short",
      frontDesign: /logo/.test(text) ? "Chest logo with contrast trim" : "Centre chest crest with accent trim",
      backDesign: "Player name above a large block number",
      gradient: {
        enabled: /gradient|fade|ombre/.test(text),
        from: primary.toUpperCase(),
        to: isLight(primary) ? "#FFFFFF" : "#101B2D",
        direction: "vertical",
      },
      sport,
      source: "rules",
    };
  }

  private ruleReply(message: string, sport?: string): string {
    const text = `${message} ${sport ?? ""}`.toLowerCase();
    const resolvedSport = sportFromText(text) ?? sport;
    const palette = SPORT_COLOURS[resolvedSport ?? ""] ?? ["#101B2D", "#C8F000", "#FFFFFF"];
    const pattern = SPORT_PATTERNS[resolvedSport ?? ""] ?? "stripes";
    return (
      `For ${resolvedSport ?? "your"} kit, start with ${palette[0]} as the base, ${palette[1]} for the ` +
      `body panels and ${palette[2]} for trim. A ${pattern} pattern reads clearly on the field and ` +
      `reproduces well in dye sublimation. Keep the crest on the left chest, put the number '${"7"}' large ` +
      `on the back, and hold contrast above 4.5:1 so names stay legible. Open the 3D studio to apply ` +
      `these values and adjust from there.`
    );
  }

  private ruleSuggestions(message: string, sport?: string): string[] {
    const text = `${message} ${sport ?? ""}`.toLowerCase();
    const resolved = sportFromText(text) ?? sport;
    return [
      `Try a two-colour base with one accent — for ${resolved ?? "this sport"} a dark base with a bright accent photographs best.`,
      `Increase contrast between the name and the back panel so lettering stays readable at distance.`,
      `Add a subtle pattern only to the sleeves so the jersey still looks clean from the front.`,
      `Ask for a variation that keeps the colours but swaps the pattern to see a genuinely different option.`,
    ];
  }

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  private normaliseProperties(
    input: Record<string, unknown>,
    prompt: string,
    source: "ai" | "rules"
  ): DesignProperties {
    const fallback = this.rulesToDesignProperties(prompt);
    const hex = (value: unknown, alt: string) =>
      typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim().toUpperCase() : alt;

    const patterns = [
      "solid", "stripes", "pinstripe", "hoops", "diagonal", "chevron", "sash",
      "dots", "gradient", "geometric", "abstract", "camouflage",
    ];
    const patternCandidate = typeof input["patternType"] === "string" ? input["patternType"].toLowerCase() : "";
    const gradientInput = (input["gradient"] ?? {}) as Record<string, unknown>;
    const direction = ["vertical", "horizontal", "diagonal"].includes(String(gradientInput["direction"]))
      ? (String(gradientInput["direction"]) as DesignProperties["gradient"]["direction"])
      : "vertical";

    return {
      primaryColour: hex(input["primaryColour"], fallback.primaryColour),
      secondaryColour: hex(input["secondaryColour"], fallback.secondaryColour),
      accentColour: hex(input["accentColour"], fallback.accentColour),
      patternType: patterns.includes(patternCandidate) ? patternCandidate : fallback.patternType,
      collarStyle: (["crew", "v-neck", "polo", "collar-less"] as const).find(
        (c) => c === input["collarStyle"]
      ) ?? fallback.collarStyle,
      sleeveStyle: (["short", "long", "sleeveless", "raglan"] as const).find(
        (s) => s === input["sleeveStyle"]
      ) ?? fallback.sleeveStyle,
      frontDesign:
        typeof input["frontDesign"] === "string" && input["frontDesign"].trim()
          ? input["frontDesign"].trim().slice(0, 120)
          : fallback.frontDesign,
      backDesign:
        typeof input["backDesign"] === "string" && input["backDesign"].trim()
          ? input["backDesign"].trim().slice(0, 120)
          : fallback.backDesign,
      gradient: {
        enabled: Boolean(gradientInput["enabled"] ?? fallback.gradient.enabled),
        from: hex(gradientInput["from"], fallback.gradient.from),
        to: hex(gradientInput["to"], fallback.gradient.to),
        direction,
      },
      sport: typeof input["sport"] === "string" ? input["sport"].slice(0, 40) : fallback.sport,
      source,
    };
  }

  private assertQuota(userId: string, capability: "image" | "text") {
    const quota = this.store.consumeQuota(userId, capability);
    if (!quota.allowed) {
      throw new BadRequestException(
        `Daily ${capability} AI limit reached for this account (${quota.limit} per day). ` +
          "An administrator can raise it in Admin → AI Providers."
      );
    }
  }

  private variationCount(): number {
    // Drawing is local, so several variations of one brief cost nothing extra.
    const max = parseInt(process.env["AI_DESIGN_MAX_VARIATIONS"] ?? "3", 10) || 3;
    return Math.max(1, Math.min(4, max));
  }

  /** A flat fabric swatch gets a fresh seed on every generate so it varies. */
  private patternSeed(description: string, palette: string[]): number {
    const source = `${description}|${palette.join(",")}|${Date.now()}`;
    let hash = 0;
    for (let i = 0; i < source.length; i++) {
      hash = (Math.imul(hash, 31) + source.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  /**
   * Parses a design brief into everything the kit renderer needs: the sport cut,
   * the brief's colours, its pattern, plus any team name, player name and number
   * it mentions. Later variations swap the pattern so the concepts differ.
   */
  private kitBrief(prompt: string, index: number): KitArtworkBrief {
    const text = prompt.toLowerCase();
    const sport = sportFromText(text);
    const palette = this.paletteFromPrompt(prompt);
    const colours: [string, string, string] =
      index % 2 === 0 ? [palette[0], palette[1], palette[2]] : [palette[0], palette[2], palette[1]];

    const sleeve: KitArtworkBrief["sleeve"] = /sleeveless|tank|singlet|vest/.test(text)
      ? "sleeveless"
      : /long sleeve|full sleeve/.test(text)
        ? "long"
        : sport === "basketball"
          ? "sleeveless"
          : "short";

    const collar: KitArtworkBrief["collar"] = /polo/.test(text)
      ? "polo"
      : /v-?neck/.test(text)
        ? "v-neck"
        : /collar-?less|round neck|mandarin/.test(text)
          ? "collar-less"
          : sport === "cricket"
            ? "polo"
            : "crew";

    return {
      sport: sport ?? "sports",
      pattern: this.variantPattern(this.patternFromPrompt(prompt), index),
      colours,
      sleeve,
      collar,
      teamName: this.teamNameFromPrompt(prompt, sport),
      playerName: this.playerNameFromPrompt(prompt),
      number: this.numberFromPrompt(prompt),
      backView: /\b(back|rear)\b/.test(text),
      variant: index,
      caption: `${sport ?? "custom"} kit · spized`,
    };
  }

  /**
   * Converts the drawn kit back into the object the 3D studio edits, so a concept
   * transfers whole: every colour slot, the pattern, a gradient, the sport's
   * garment cut, the team name and the number.
   */
  private studioConfigFromBrief(
    brief: KitArtworkBrief,
    title: string,
    sport?: string
  ): Record<string, unknown> {
    const [primary, secondary, accent] = brief.colours;
    const productId =
      sport === "cricket"
        ? "cricket-jersey"
        : sport === "football" || sport === "soccer"
          ? "football-jersey"
          : sport === "basketball" || brief.sleeve === "sleeveless"
            ? "basketball-jersey"
            : "sports-jersey";
    const fabric =
      productId === "cricket-jersey"
        ? "micro-polyester"
        : productId === "football-jersey"
          ? "dry-fit"
          : productId === "basketball-jersey"
            ? "mesh"
            : "polyester";
    const ink = isLight(primary) ? "#101B2D" : "#FFFFFF";
    const numberInk = isLight(primary) === isLight(accent) ? ink : accent;

    const texts: Array<Record<string, unknown>> = [
      {
        id: "text_team",
        kind: "team",
        value: brief.teamName,
        font: "sans",
        sizePx: 72,
        colour: ink,
        align: "center",
        placement: "centre-chest",
        offsetX: 0.5,
        offsetY: 0.28,
        rotation: 0,
      },
      {
        id: "text_number",
        kind: "number",
        value: brief.number,
        font: "block",
        sizePx: 190,
        colour: numberInk,
        align: "center",
        placement: "upper-back",
        offsetX: 0.5,
        offsetY: 0.62,
        rotation: 0,
      },
    ];
    if (brief.playerName) {
      texts.push({
        id: "text_player",
        kind: "player",
        value: brief.playerName,
        font: "sans",
        sizePx: 88,
        colour: ink,
        align: "center",
        placement: "upper-back",
        offsetX: 0.5,
        offsetY: 0.46,
        rotation: 0,
      });
    }

    return {
      schema: 2,
      productId,
      modelId: productId,
      colours: {
        primary,
        secondary,
        sleeve: primary,
        collar: accent,
        sidePanel: accent,
        shoulder: primary,
        frontPanel: primary,
        backPanel: primary,
      },
      fabric,
      pattern: brief.pattern,
      gradient: {
        enabled: brief.pattern === "gradient",
        from: primary,
        to: secondary,
        direction: "vertical",
      },
      logos: [],
      texts,
      view: brief.backView ? "back" : "perspective",
      designName: title,
    };
  }

  /** Keeps concept 1 exactly as asked, then varies the print for later concepts. */
  private variantPattern(base: string, index: number): string {
    if (index === 0) return base;
    const cycle = ["stripes", "geometric", "hoops", "chevron", "sash", "diagonal", "dots", "abstract"];
    const start = Math.max(0, cycle.indexOf(base));
    return cycle[(start + index) % cycle.length];
  }

  private teamNameFromPrompt(prompt: string, sport?: string): string {
    const quoted = /["“”']([A-Za-z][A-Za-z0-9 &.\-']{2,24})["“”']/.exec(prompt);
    if (quoted) return quoted[1].trim();
    const afterFor = /\bfor\s+([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,2})/.exec(prompt);
    if (afterFor) return afterFor[1].trim();
    return sport ? `${sport.toUpperCase()} CLUB` : "SPIZED";
  }

  private playerNameFromPrompt(prompt: string): string | undefined {
    const match = /\b(?:player\s+name|name)\s*[:\-]?\s*([A-Z][A-Za-z.'-]*(?:\s+[A-Z][A-Za-z.'-]*)?)/.exec(prompt);
    return match?.[1]?.trim();
  }

  private numberFromPrompt(prompt: string): string {
    const match = /\b(?:number|no\.?|#)\s*(\d{1,2})\b/i.exec(prompt);
    return (match?.[1] ?? "07").padStart(2, "0");
  }

  private imageSize(): { width: number; height: number } {
    const raw = (process.env["AI_DESIGN_SIZE"] || "1024x1024").trim();
    const match = /^(\d{2,4})x(\d{2,4})$/.exec(raw);
    return { width: match ? Number(match[1]) : 1024, height: match ? Number(match[2]) : 1024 };
  }

  private titleFromPrompt(prompt: string, index: number): string {
    const templates = ["Modern Athletic", "Bold Team", "Premium", "Vibrant", "Clean Competitive"];
    const sport = sportFromText(prompt.toLowerCase());
    return `${templates[index % templates.length]} ${sport ? sport.charAt(0).toUpperCase() + sport.slice(1) : "Jersey"} ${index + 1}`;
  }

  private descriptionFromPrompt(prompt: string, index: number): string {
    const sport = sportFromText(prompt.toLowerCase());
    const prefix = sport ? `${sport.charAt(0).toUpperCase() + sport.slice(1)} kit` : "Jersey";
    return `${prefix} concept ${index + 1} built from your brief, ready to refine in the 3D studio.`;
  }

  private paletteFromPrompt(prompt: string): string[] {
    // Colour words that belong to a team name ("Royal Strikers" -> royal blue)
    // are not part of the kit brief, so parse colours from the brief only.
    const text = prompt
      .toLowerCase()
      .replace(/\bfor\s+[^,.;]+/g, " ")
      .replace(/\b(?:number|no\.?|#)\s*\d+/g, " ");
    const sport = sportFromText(text);
    const fallback = SPORT_COLOURS[sport ?? ""] ?? ["#101B2D", "#C8F000", "#FFFFFF"];
    const named = coloursFromText(text);
    if (!named.length) return fallback;

    const primary = named[0];
    const secondary = named[1] ?? fallback[1];
    // A third colour the brief names wins. Otherwise pick a trim that does not
    // repeat the two it did name, so "black and gold" never gets a lime accent.
    const used = new Set([primary, secondary]);
    const accent =
      [named[2], isLight(primary) ? "#101B2D" : "#FFFFFF", isLight(primary) ? "#FFFFFF" : "#242B35", fallback[2], "#D69E2E"].find(
        (colour) => colour && !used.has(colour)
      ) ?? fallback[2];
    return [primary, secondary, accent];
  }

  private patternFromPrompt(prompt: string): string {
    const text = prompt.toLowerCase();
    const match = Object.entries({
      geometric: ["geometric", "triangle", "block"],
      camouflage: ["camo", "camouflage"],
      stripes: ["stripe"],
      hoops: ["hoop", "band"],
      chevron: ["chevron", "arrow"],
      gradient: ["gradient", "fade"],
      diagonal: ["diagonal", "wave"],
      abstract: ["abstract"],
      sash: ["sash"],
      dots: ["dot"],
    }).find(([, words]) => words.some((w) => text.includes(w)))?.[0];
    return match ?? SPORT_PATTERNS[sportFromText(text) ?? ""] ?? "stripes";
  }

  /** Deterministic id helper kept for symmetry with other services. */
  static fingerprint(value: string): string {
    return crypto.createHash("sha1").update(value).digest("hex").slice(0, 10);
  }
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Layers,
  Lightbulb,
  MessageSquare,
  Palette,
  Send,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState, Input, Select } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  aiDesignService,
  aiPatternService,
  aiTextService,
  type AiDesignConcept,
  type AiDesignProperties,
  type AiPattern,
  type AiUsageInfo,
} from "@/lib/ai-services";
import {
  PATTERNS,
  defaultConfig,
  encodeConfig,
  normaliseConfig,
  type DesignConfig,
  type GarmentId,
} from "@/lib/studio/config";

// ----------------------------------------------------------------------
// AI design page.
// Every request goes to this project's backend (/ai/...), which selects a
// provider, enforces quotas and never exposes credentials. Guests can preview
// the flow, but generation requires a signed-in session.
// ----------------------------------------------------------------------

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  source?: "ai" | "rules";
}

const PATTERN_CATEGORIES = [
  { id: "geometric", label: "Geometric" },
  { id: "abstract", label: "Abstract" },
  { id: "gradient", label: "Gradient" },
  { id: "camouflage", label: "Camouflage" },
  { id: "wave", label: "Wave" },
  { id: "stripes", label: "Stripes" },
  { id: "chevron", label: "Chevron" },
  { id: "hoops", label: "Hoops" },
];

const EXAMPLE_PROMPTS = [
  "Create a black and gold cricket jersey with a modern geometric pattern, golden stripes and a professional athletic appearance.",
  "Design a red and white football kit with bold stripes and a premium look.",
  "Make a black basketball jersey with lime accent panels and a sporty font.",
  "Create a green and gold volleyball jersey with chevron pattern and space for a sponsor logo.",
];

export function AIDesignPage() {
  const { token } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ---- Design concepts ----
  const [prompt, setPrompt] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [concepts, setConcepts] = useState<AiDesignConcept[]>([]);
  const [selectedConcept, setSelectedConcept] = useState<AiDesignConcept | null>(null);
  const [appliedToStudio, setAppliedToStudio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [usage, setUsage] = useState<AiUsageInfo | null>(null);

  // ---- Prompt → structured properties ----
  const [brief, setBrief] = useState("");
  const [converting, setConverting] = useState(false);
  const [properties, setProperties] = useState<AiDesignProperties | null>(null);
  const [propertiesNote, setPropertiesNote] = useState<string | null>(null);

  // ---- Design assistant ----
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  // ---- Pattern generator ----
  const [patternCategory, setPatternCategory] = useState("geometric");
  const [patternPrompt, setPatternPrompt] = useState("");
  const [patternColours, setPatternColours] = useState(["#101B2D", "#C8F000", "#FFFFFF"]);
  const [patternBusy, setPatternBusy] = useState(false);
  const [patternResult, setPatternResult] = useState<AiPattern | null>(null);
  const [library, setLibrary] = useState<AiPattern[]>([]);

  const loadUsage = useCallback(async () => {
    if (!token) return;
    try {
      setUsage(await aiDesignService.usage(token));
    } catch {
      // Usage is informational; a failure here must not block generation.
    }
  }, [token]);

  const loadLibrary = useCallback(async () => {
    if (!token) return;
    try {
      setLibrary(await aiPatternService.list(token));
    } catch {
      // The library is optional; ignore transient failures.
    }
  }, [token]);

  useEffect(() => {
    void loadUsage();
    void loadLibrary();
  }, [loadUsage, loadLibrary]);

  const freeTier = usage?.freeTier ?? false;
  const canGenerate = prompt.trim().length >= 10;

  // ---- Generate jersey concepts ----
  const handleGenerate = async () => {
    if (!canGenerate) {
      setError("Please describe your design in at least 10 characters.");
      return;
    }
    if (!token) {
      setError("Sign in to generate designs with the live AI service.");
      return;
    }
    setError(null);
    setNotice(null);
    setConcepts([]);
    setSelectedConcept(null);
    setAppliedToStudio(false);
    setGenerating(true);

    let referenceImage: string | undefined;
    if (imageFile) {
      referenceImage = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(imageFile);
      });
    }

    try {
      const result = await aiDesignService.generate(token, { prompt, referenceImage });
      setConcepts(result.concepts);
      setSelectedConcept(result.concepts[0] ?? null);
      setUsage((prev) =>
        prev ? { ...prev, used: prev.used + 1, remaining: Math.max(0, prev.remaining - 1), provider: result.provider ?? prev.provider } : prev
      );
      void loadUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Design generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  // ---- Prompt → structured properties ----
  const handleConvert = async () => {
    if (!token) {
      setError("Sign in to convert a brief into editable design properties.");
      return;
    }
    if (brief.trim().length < 6) {
      setError("Write a short brief first (at least 6 characters).");
      return;
    }
    setConverting(true);
    setError(null);
    setPropertiesNote(null);
    try {
      const result = await aiDesignService.promptToDesign(token, brief.trim());
      setProperties(result.properties);
      setPropertiesNote(
        `${result.explanation}${result.provider ? ` Provider: ${result.provider}.` : ""}`
      );
      void loadUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert the brief.");
    } finally {
      setConverting(false);
    }
  };

  // ---- Design assistant ----
  const ask = async (message: string) => {
    if (!token) {
      setError("Sign in to use the design assistant.");
      return;
    }
    const text = message.trim();
    if (!text) return;
    setAssistantBusy(true);
    setError(null);
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setAssistantInput("");
    try {
      const result = await aiTextService.assistant(token, { message: text, history });
      setMessages((prev) => [...prev, { role: "assistant", content: result.reply, source: result.source }]);
      setSuggestions(result.suggestions);
      void loadUsage();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "The assistant is unavailable right now.",
        },
      ]);
    } finally {
      setAssistantBusy(false);
    }
  };

  // ---- Patterns ----
  const handlePattern = async () => {
    if (!token) {
      setError("Sign in to generate patterns.");
      return;
    }
    setPatternBusy(true);
    setError(null);
    try {
      const result = await aiPatternService.generate(token, {
        prompt: patternPrompt.trim() || undefined,
        category: patternCategory,
        colours: patternColours,
        save: true,
      });
      setPatternResult(result.patterns[0] ?? null);
      setNotice("Pattern generated and added to your pattern library.");
      await loadLibrary();
      await loadUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pattern generation failed.");
    } finally {
      setPatternBusy(false);
    }
  };

  // ---- Studio handoff ----
  // The whole concept travels with the click: the backend sends the same design
  // as a studio configuration, which is encoded into the URL the same way a
  // shared design is, so the studio opens it as one editable design.
  const openInStudio = (config: DesignConfig) => {
    const params = new URLSearchParams({
      design: encodeConfig(normaliseConfig(config)),
      from: "ai",
    });
    router.push(`/design-studio?${params.toString()}`);
  };

  const applyConcept = (concept: AiDesignConcept) => {
    setAppliedToStudio(true);
    if (concept.config) {
      openInStudio(normaliseConfig(concept.config));
      return;
    }
    // Older backend shape: at least carry the colours and pattern across.
    const params = new URLSearchParams({
      base: concept.colours[0] ?? "#101B2D",
      accent: concept.colours[1] ?? "#C8F000",
      pattern: concept.pattern,
      from: "ai",
    });
    router.push(`/design-studio?${params.toString()}`);
  };

  const applyProperties = () => {
    if (!properties) return;
    const garment: GarmentId =
      properties.sleeveStyle === "sleeveless" || properties.sport === "basketball"
        ? "basketball-jersey"
        : properties.sport === "football"
          ? "football-jersey"
          : properties.sport === "cricket"
            ? "cricket-jersey"
            : "sports-jersey";
    const seed = defaultConfig(garment);
    const accent = properties.accentColour || properties.secondaryColour;
    const direction = ["vertical", "horizontal", "diagonal"].includes(properties.gradient?.direction)
      ? (properties.gradient.direction as DesignConfig["gradient"]["direction"])
      : "vertical";
    openInStudio({
      ...seed,
      colours: {
        ...seed.colours,
        primary: properties.primaryColour,
        secondary: properties.secondaryColour,
        sleeve: properties.primaryColour,
        collar: accent,
        sidePanel: accent,
        shoulder: properties.primaryColour,
        frontPanel: properties.primaryColour,
        backPanel: properties.primaryColour,
      },
      pattern: (PATTERNS.some((p) => p.id === properties.patternType)
        ? properties.patternType
        : seed.pattern) as DesignConfig["pattern"],
      gradient: {
        enabled: Boolean(properties.gradient?.enabled),
        from: properties.gradient?.from || properties.primaryColour,
        to: properties.gradient?.to || properties.secondaryColour,
        direction,
      },
      designName: properties.sport ? `${properties.sport} design` : seed.designName,
    });
  };

  const applyPattern = (pattern: AiPattern) => {
    const params = new URLSearchParams({
      pattern: pattern.patternId,
      base: pattern.colours[0] ?? "#101B2D",
      accent: pattern.colours[1] ?? "#C8F000",
    });
    router.push(`/design-studio?${params.toString()}`);
  };

  const handleUploadImage = (file: File | null) => {
    setImageFile(file);
    if (file) {
      setImagePreview(URL.createObjectURL(file));
      setError(null);
    } else {
      setImagePreview(null);
    }
  };

  return (
    <main className="pt-20 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6">
          <div className="flex items-center gap-2">
            <Badge variant="lime">AI Design Studio</Badge>
            <span className="text-sm text-steel">Concepts, patterns and a design assistant</span>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-steel">
            Describe the jersey you want and the AI generates concepts you can refine in the 3D studio.
            You can also convert a brief into editable properties, generate patterns for the library,
            and ask the assistant for colour and pattern advice.
          </p>
        </div>

        {error && (
          <Alert variant="error" className="mt-4">
            {error}
          </Alert>
        )}
        {notice && (
          <Alert variant="info" className="mt-4">
            {notice}
          </Alert>
        )}
        {!token && (
          <Alert variant="warning" className="mt-4" title="Sign in to use AI generation">
            AI requests are proxied through your backend with a per-account quota.{" "}
            <a href="/account" className="font-semibold underline underline-offset-2">
              Sign in
            </a>{" "}
            to generate designs, patterns and assistant replies.
          </Alert>
        )}

        {/* A. Design concepts */}
        <Card className="p-5 mt-6">
          <h2 className="text-base font-semibold text-navy">1. Generate jersey concepts</h2>
          <div className="mt-3 flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy">Describe your design</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Create a black and gold cricket jersey with a modern geometric pattern, golden stripes and a professional athletic appearance."
                rows={4}
                className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:ring-offset-2 focus:border-navy"
              />
              <p className="mt-1.5 text-xs text-steel">
                Be specific: sport, colours, pattern style, collar and mood. Front and back views are
                rendered by the 3D studio after you apply a concept.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => handleUploadImage(e.target.files?.[0] ?? null)}
                />
                <label className="cursor-pointer">
                  <Button variant="secondary" size="sm" leftIcon={<Upload size={14} />} className="w-full">
                    Reference image
                  </Button>
                </label>
              </div>
              <p className="text-xs text-steel leading-relaxed">
                Optional. The brief is recorded with the request; kit artwork itself is drawn from
                the sport, colours, pattern and any team name or number you describe.
              </p>
            </div>

            {imagePreview && (
              <div className="relative rounded-xl overflow-hidden border border-grey/40 max-h-40 bg-grey/5 flex items-center justify-center">
                <img src={imagePreview} alt="Reference" className="max-h-full max-w-full object-contain" />
                <button
                  onClick={() => handleUploadImage(null)}
                  className="absolute top-2 right-2 rounded-full bg-navy/80 text-white p-1"
                  aria-label="Remove reference image"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-steel">
                <AlertCircle size={14} />
                {usage?.live
                  ? `Kit artwork rendered from your brief · ${usage.provider ?? "Spized Kit Engine"}${
                      freeTier ? " · free, no provider key needed" : ""
                    }`
                  : "Design generation is unavailable right now. Try again in a moment."}
              </div>
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleGenerate()}
                isLoading={generating}
                disabled={!canGenerate}
                leftIcon={generating ? <Sparkles size={16} className="animate-spin" /> : <Wand2 size={16} />}
              >
                {generating ? "Generating..." : "Generate Designs"}
              </Button>
            </div>

            {usage && (
              <p className="text-xs text-steel">
                Daily image usage: {usage.used} / {usage.limit}
                {usage.textLimit != null ? ` · assistant replies: ${usage.textUsed ?? 0} / ${usage.textLimit}` : ""}
              </p>
            )}
          </div>
        </Card>

        {concepts.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-navy">Design concepts</h2>
              <span className="text-xs text-steel">{concepts.length} concept(s)</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              {concepts.map((concept) => (
                <Card key={concept.id} hover className="p-4">
                  <div className="aspect-square rounded-xl overflow-hidden bg-grey/10 mb-3">
                    <img src={concept.imageUrl} alt={concept.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-navy text-sm">{concept.title}</h3>
                      <p className="mt-0.5 text-xs text-steel leading-relaxed">{concept.description}</p>
                    </div>
                    {selectedConcept?.id === concept.id ? (
                      <Badge variant="lime" className="shrink-0">Selected</Badge>
                    ) : (
                      <button
                        onClick={() => setSelectedConcept(concept)}
                        className="shrink-0 rounded-full border border-grey/40 px-2.5 py-1 text-[10px] text-charcoal hover:border-navy hover:text-navy transition-colors"
                      >
                        Select
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex gap-1.5 flex-wrap">
                    {concept.colours.map((colour) => (
                      <span
                        key={colour}
                        className="h-5 w-5 rounded-full border border-grey/40"
                        style={{ backgroundColor: colour }}
                        title={colour}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[10px] text-steel uppercase tracking-wider">Pattern: {concept.pattern}</span>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<ArrowRight size={12} />}
                      onClick={() => applyConcept(concept)}
                    >
                      Apply to Studio
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            {appliedToStudio && (
              <div className="mt-4 flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-xl px-4 py-3 border border-green-200">
                <Check size={16} />
                Concept applied to the design studio as starting configuration.
              </div>
            )}
          </div>
        )}

        {concepts.length === 0 && !generating && (
          <EmptyState
            icon={<Sparkles size={36} />}
            title="Generate your first design concept"
            description="Enter a description above, then refine the result in the 3D design studio."
            action={
              <Button
                variant="secondary"
                leftIcon={<ArrowRight size={14} />}
                onClick={() => {
                  setPrompt(EXAMPLE_PROMPTS[0]);
                  setError(null);
                  setNotice(null);
                }}
              >
                Try an example prompt
              </Button>
            }
            className="py-14"
          />
        )}

        {/* D. Prompt → editable properties */}
        <Card className="p-5 mt-8">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-navy" />
            <h2 className="text-base font-semibold text-navy">2. Turn a brief into editable properties</h2>
          </div>
          <p className="mt-1 text-xs text-steel">
            Converts natural language into colours, pattern, collar, sleeves, front/back design and
            gradient — the same values the 3D studio edits.
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Design brief"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="Black and gold cricket jersey with geometric pattern, polo collar, short sleeves"
              />
            </div>
            <Button variant="primary" onClick={() => void handleConvert()} isLoading={converting} className="sm:mb-0.5">
              Convert to properties
            </Button>
          </div>

          {properties && (
            <div className="mt-5 rounded-xl border border-grey/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={properties.source === "ai" ? "lime" : "outline"} className="text-[10px]">
                    {properties.source === "ai" ? "AI structured" : "Local rules"}
                  </Badge>
                  {properties.sport && <span className="text-xs text-steel">Sport: {properties.sport}</span>}
                </div>
                <Button variant="secondary" size="sm" leftIcon={<ArrowRight size={12} />} onClick={applyProperties}>
                  Apply to Studio
                </Button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Property label="Primary" value={properties.primaryColour} swatch={properties.primaryColour} />
                <Property label="Secondary" value={properties.secondaryColour} swatch={properties.secondaryColour} />
                <Property label="Accent" value={properties.accentColour} swatch={properties.accentColour} />
                <Property label="Pattern" value={properties.patternType} />
                <Property label="Collar" value={properties.collarStyle} />
                <Property label="Sleeves" value={properties.sleeveStyle} />
                <Property label="Front" value={properties.frontDesign} />
                <Property label="Back" value={properties.backDesign} />
                <Property
                  label="Gradient"
                  value={properties.gradient.enabled ? `${properties.gradient.from} → ${properties.gradient.to} (${properties.gradient.direction})` : "Off"}
                />
              </div>
              {propertiesNote && <p className="mt-3 text-xs text-steel">{propertiesNote}</p>}
            </div>
          )}
        </Card>

        {/* B. Pattern generator */}
        <Card className="p-5 mt-8">
          <div className="flex items-center gap-2">
            <Palette size={18} className="text-navy" />
            <h2 className="text-base font-semibold text-navy">3. Generate a jersey pattern</h2>
          </div>
          <p className="mt-1 text-xs text-steel">
            Creates a tileable pattern, saves it to the pattern library and lets you open it in the studio.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Select
              label="Pattern type"
              value={patternCategory}
              onChange={(e) => setPatternCategory(e.target.value)}
              options={PATTERN_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
            />
            <Input
              label="Style notes (optional)"
              value={patternPrompt}
              onChange={(e) => setPatternPrompt(e.target.value)}
              placeholder="Subtle, small scale, high contrast"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {patternColours.map((colour, index) => (
              <div key={index}>
                <label className="mb-1 block text-xs text-steel">
                  {index === 0 ? "Base" : index === 1 ? "Accent" : "Highlight"}
                </label>
                <input
                  type="color"
                  value={colour}
                  onChange={(e) => {
                    const next = [...patternColours];
                    next[index] = e.target.value;
                    setPatternColours(next);
                  }}
                  className="h-10 w-16 cursor-pointer rounded-lg border border-grey/60 bg-white p-0.5"
                  aria-label={`Pattern colour ${index + 1}`}
                />
              </div>
            ))}
            <Button variant="primary" onClick={() => void handlePattern()} isLoading={patternBusy} leftIcon={<Palette size={14} />}>
              Generate pattern
            </Button>
          </div>

          {patternResult && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-grey/40 p-3 sm:flex-row">
              <img
                src={patternResult.imageUrl}
                alt={patternResult.name}
                className="h-32 w-32 rounded-lg object-cover bg-grey/10"
              />
              <div className="flex-1">
                <p className="text-sm font-semibold text-navy">{patternResult.name}</p>
                <p className="mt-0.5 text-xs text-steel">{patternResult.prompt}</p>
                <div className="mt-2 flex gap-1.5">
                  {patternResult.colours.map((colour) => (
                    <span key={colour} className="h-4 w-4 rounded-full border border-grey/40" style={{ backgroundColor: colour }} />
                  ))}
                </div>
                <Button variant="secondary" size="sm" className="mt-3" leftIcon={<ArrowRight size={12} />} onClick={() => applyPattern(patternResult)}>
                  Use pattern in studio
                </Button>
              </div>
            </div>
          )}

          {library.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-steel">Pattern library · {library.length}</p>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {library.map((pattern) => (
                  <button
                    key={pattern.id}
                    onClick={() => applyPattern(pattern)}
                    className="group rounded-xl border border-grey/40 overflow-hidden text-left hover:border-navy transition-colors"
                  >
                    <img src={pattern.imageUrl} alt={pattern.name} className="aspect-square w-full object-cover bg-grey/10" />
                    <span className="block truncate px-2 py-1.5 text-[11px] text-charcoal group-hover:text-navy">
                      {pattern.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* C. Design assistant */}
        <Card className="p-5 mt-8">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-navy" />
            <h2 className="text-base font-semibold text-navy">4. Ask the design assistant</h2>
          </div>
          <p className="mt-1 text-xs text-steel">
            Colour combinations, pattern ideas for your sport, prompt improvements and modification
            suggestions. Replies come from a connected text provider, or from the local rules engine
            when none is configured.
          </p>

          <div className="mt-3 space-y-2">
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {[
                  "Suggest a colour combination for a cricket kit",
                  "Which pattern suits basketball best?",
                  "Improve this brief: blue jersey, sporty",
                ].map((starter) => (
                  <button
                    key={starter}
                    onClick={() => void ask(starter)}
                    className="rounded-full border border-grey/40 px-3 py-1.5 text-xs text-charcoal hover:border-navy hover:text-navy transition-colors"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-navy px-3 py-2 text-sm text-white"
                    : "max-w-[90%] rounded-xl bg-grey/10 px-3 py-2 text-sm text-charcoal"
                }
              >
                {message.content}
                {message.role === "assistant" && message.source && (
                  <span className="mt-1 block text-[10px] uppercase tracking-wider text-steel">
                    {message.source === "ai" ? "AI provider" : "Local rules"}
                  </span>
                )}
              </div>
            ))}
          </div>

          {suggestions.length > 0 && (
            <div className="mt-3 rounded-xl bg-lime/10 px-3 py-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-navy">
                <Lightbulb size={13} /> Suggestions
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs text-charcoal">
                {suggestions.map((suggestion) => (
                  <li key={suggestion}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-3 flex gap-2">
            <input
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(assistantInput);
                }
              }}
              placeholder="Ask about colours, patterns or how to improve your prompt…"
              className="flex-1 rounded-xl border border-grey/70 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-steel focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => void ask(assistantInput)}
              isLoading={assistantBusy}
              disabled={!assistantInput.trim()}
              leftIcon={<Send size={14} />}
            >
              Ask
            </Button>
          </div>
        </Card>

        {/* Example prompts */}
        <Card className="p-5 mt-8">
          <h3 className="text-sm font-semibold text-navy mb-3">Example prompts</h3>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((example) => (
              <button
                key={example}
                onClick={() => {
                  setPrompt(example);
                  setError(null);
                  setNotice(null);
                }}
                className="rounded-full border border-grey/40 px-3 py-1.5 text-xs text-charcoal hover:border-navy hover:text-navy transition-colors"
              >
                {example.length > 48 ? `${example.slice(0, 46)}…` : example}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}

function Property({ label, value, swatch }: { label: string; value: string; swatch?: string }) {
  return (
    <div className="rounded-lg bg-grey/5 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-steel">{label}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-charcoal">
        {swatch && <span className="h-3.5 w-3.5 rounded-full border border-grey/40" style={{ backgroundColor: swatch }} />}
        <span className="break-words">{value}</span>
      </p>
    </div>
  );
}

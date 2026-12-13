"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Mic, MicOff, Volume2, VolumeX, AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/ui";
import { translateBrief } from "@/lib/studio/voice-brief";
import {
  fetchVoiceLanguages,
  checkVoiceLanguage,
  voiceConverse,
  ApiVoiceLanguageList,
  ApiVoiceLanguageCheck,
  ApiVoiceLanguageCheckWithDevice,
  ApiVoiceReply,
} from "@/lib/api-client";

// A compact mic button for the AI design tab: tap to speak a brief in one of the
// supported Indian languages, get an on-device design suggestion back, and hear it
// spoken back. The language-quality bar is shown before speech starts so the user
// can see which languages their browser/device can actually handle.

interface StudioMicButtonProps {
  /** Fired when the assistant derives a design suggestion from what the user said.
   *  `suggestion` is a lightweight hint the parent can map to a design preset / config
   *  (colour, pattern, sport, player number). It is not a full DesignPreset — the parent
   *  decides how to apply it. */
  onSuggestion: (suggestion: {
    text: string;
    colour?: string;
    pattern?: string;
    sport?: string;
    number?: string;
    notes?: string;
  }) => void;
  audioId?: string;
  /** Signed-in access token for the optional server voice check. Guests still get the
   *  browser's own on-device speech engine. */
  token?: string | null;
  /** Language the mic opens on — the visitor's browser language when we support it. */
  defaultLanguage?: string;
}

//Every language the server accepts for voice, with its own name so speakers can find it.
const VOICE_LANGUAGES: Array<{ code: string; name: string }> = [
  { code: "en-IN", name: "English" },
  { code: "hi-IN", name: "हिन्दी" },
  { code: "ta-IN", name: "தமிழ்" },
  { code: "te-IN", name: "తెలుగు" },
  { code: "ml-IN", name: "മലയാളം" },
  { code: "kn-IN", name: "ಕನ್ನಡ" },
  { code: "bn-IN", name: "বাংলা" },
  { code: "gu-IN", name: "ગુજરાતી" },
  { code: "mr-IN", name: "मराठी" },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ" },
  { code: "ur-IN", name: "اردو" },
  { code: "or-IN", name: "ଓଡ଼ିଆ" },
  { code: "as-IN", name: "অসমীয়া" },
];

function firstVoiceLanguage(preferred?: string): string {
  if (preferred && VOICE_LANGUAGES.some((l) => l.code === preferred)) return preferred;
  return "en-IN";
}

// The Web Speech API exposes TWO different things: `window.speechSynthesis` is the
// instance with speak/cancel/getVoices, while `window.SpeechSynthesis` is only the
// interface constructor (it has no cancel at all). Calling `.cancel()` on the
// constructor throws "SpeechSynthesis.cancel is not a function" and crashes the page,
// so every call here goes through the accessors below.
type RecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
  start: () => void;
  stop: () => void;
}

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getSynth(): SpeechSynthesis | null {
  if (typeof window === "undefined") return null;
  const synth = window.speechSynthesis;
  return synth && typeof synth.speak === "function" ? synth : null;
}

function installedVoices(synth: SpeechSynthesis | null): SpeechSynthesisVoice[] {
  try {
    if (!synth || typeof synth.getVoices !== "function") return [];
    return synth.getVoices() ?? [];
  } catch {
    return [];
  }
}

export function StudioMicButton({ onSuggestion, audioId, token, defaultLanguage }: StudioMicButtonProps) {
  // We do NOT keep a single global language — the user picks a language for this
  // speaking session, and the quality bar reflects the device's ability for that
  // chosen language.
  const [language, setLanguage] = useState(() => firstVoiceLanguage(defaultLanguage));
  const [languages, setLanguages] = useState<ApiVoiceLanguageList | null>(null);
  const [languageCheck, setLanguageCheck] = useState<ApiVoiceLanguageCheckWithDevice | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [transcript, setTranscript] = useState("");
  // The English design prompt the spoken words were translated into, shown to the user.
  const [prompt, setPrompt] = useState("");
  const [replying, setReplying] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chrome fills its voice list asynchronously; bumping this re-runs the language probe.
  const [voicesVersion, setVoicesVersion] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const transcriptRef = useRef<string>("");

  // Load the server's accepted language list + config state once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchVoiceLanguages(token ?? "");
        if (!cancelled) setLanguages(list);
      } catch {
        // Guests (or a build without voice routes) rely on the on-device engine only.
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  // Reload the voice list when the browser finishes loading it (Chrome-style), then re-probe.
  useEffect(() => {
    const synth = getSynth();
    if (!synth) return;
    synthRef.current = synth;
    const onVoicesChanged = () => setVoicesVersion((v) => v + 1);
    setVoicesVersion((v) => v + 1);
    if (typeof synth.addEventListener !== "function") return;
    synth.addEventListener("voiceschanged", onVoicesChanged);
    return () => synth.removeEventListener("voiceschanged", onVoicesChanged);
  }, []);

  // Probe the browser's speech capabilities for the chosen language and re-probe when it changes.
  useEffect(() => {
    let mounted = true;

    (async () => {
      // Honest device-side probe: recognition needs a browser engine; read-aloud needs an
      // installed voice for this language. Both are reported, neither blocks typing.
      const hasRecognition = !!getRecognitionCtor();
      const synth = getSynth();
      const voices = installedVoices(synth);
      const languageOnly = language.split("-")[0].toLowerCase();
      const exactMatch = voices.some((v) => v.lang?.toLowerCase() === language.toLowerCase());
      const familyMatch = voices.some((v) => {
        const tag = (v.lang || "").toLowerCase();
        return tag.startsWith(languageOnly + "-") || tag === languageOnly;
      });
      const deviceLikelySupports: ApiVoiceLanguageCheckWithDevice["deviceLikelySupports"] =
        exactMatch ? "exact" : familyMatch ? "family" : "unknown";

      // Ask the server what it accepts for this language (policy side of the quality bar).
      let serverCheck: ApiVoiceLanguageCheck | null = null;
      try {
        serverCheck = await checkVoiceLanguage(token ?? "", language);
      } catch {
        // Unauthenticated studio sessions simply skip the server policy check.
      }

      if (!mounted) return;
      setLanguageCheck({
        language,
        accepted: serverCheck?.accepted ?? true,
        sttConfigured: serverCheck?.sttConfigured ?? false,
        ttsConfigured: serverCheck?.ttsConfigured ?? false,
        demoMode: serverCheck?.demoMode ?? true,
        note:
          serverCheck?.note ??
          (hasRecognition
            ? undefined
            : "This browser does not expose a speech-recognition engine, so the mic cannot listen here. Typing your brief still works."),
        deviceLikelySupports,
        browserVoices: voices.map((v) => ({ name: v.name, lang: v.lang })),
      });
    })();

    return () => { mounted = false; };
  }, [language, token, voicesVersion]);

  const speak = useCallback((text: string) => {
    if (!ttsEnabled) return;
    const synth = synthRef.current ?? getSynth();
    if (!synth || typeof window === "undefined" || typeof window.SpeechSynthesisUtterance !== "function") {
      setError("Read-aloud is not available in this browser.");
      return;
    }
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.onstart = () => setTtsSpeaking(true);
      utterance.onend = () => setTtsSpeaking(false);
      utterance.onerror = () => setTtsSpeaking(false);
      synth.speak(utterance);
    } catch {
      setTtsSpeaking(false);
      setError("Read-aloud could not start. Check browser support.");
    }
  }, [language, ttsEnabled]);

  const startListening = useCallback(() => {
    const SR = getRecognitionCtor();
    if (!SR) {
      setVoiceUnavailable(true);
      setError("Speech recognition is not available in this browser. Type your brief instead.");
      return;
    }

    const recognition = new SR();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setTranscript("");
      setError(null);
    };
    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      transcriptRef.current = result[0].transcript;
      setTranscript(result[0].transcript);
    };
    recognition.onend = () => {
      setListening(false);
      const heard = (transcriptRef.current || "").trim();
      transcriptRef.current = "";
      setTranscript("");
      if (!heard) return;
      // The transcript arrives in the spoken language's own script. Translate it into an
      // English design brief so it becomes a usable prompt for the suggestion engine.
      const brief = translateBrief(heard);
      setPrompt(brief.text);
      setReplying(true);
      // Send the English brief to the backend assistant; on failure, keep the on-device
      // result so the user still gets something usable.
      (async () => {
        try {
          const reply: ApiVoiceReply = await voiceConverse(token ?? "", {
            language,
            text: brief.text,
            viaVoice: true,
          });
          onSuggestion({
            text: brief.text,
            colour: brief.colour,
            pattern: brief.pattern,
            sport: brief.sport,
            number: brief.number,
          });
          if (ttsEnabled) speak(reply.reply);
        } catch {
          // Best-effort on-device interpretation when the backend is unreachable.
          onSuggestion({
            text: brief.text,
            colour: brief.colour,
            pattern: brief.pattern,
            sport: brief.sport,
            number: brief.number,
          });
          if (ttsEnabled) {
            speak(
              brief.matched
                ? "Got it. I've turned that into a design brief for you."
                : "I heard you, but I could not pick out a colour or sport. Try naming one, for example red cricket jersey number seven."
            );
          }
        } finally {
          setReplying(false);
        }
      })();
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      setError(`Voice error: ${event.error}`);
      if (event.error === "not-allowed") {
        setVoiceUnavailable(true);
        setError("Microphone access was denied. You can still type your brief.");
      }
    };

    recognitionRef.current = recognition;
    try { recognition.start(); } catch {
      setError("Could not start listening. Try typing your brief instead.");
    }
  }, [language, onSuggestion, ttsEnabled, speak]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setListening(false);
  }, []);

  // Stop any read-aloud on unmount.
  useEffect(() => {
    return () => {
      try { getSynth()?.cancel(); } catch {}
    };
  }, []);

  const deviceCheck = (languageCheck as ApiVoiceLanguageCheckWithDevice | null);
  const qualityTier = deviceCheck?.deviceLikelySupports === "exact"
    ? 3
    : deviceCheck?.deviceLikelySupports === "family"
      ? 2
      : 1;

  const qualityLabel =
    qualityTier === 3
      ? "A voice for this language is installed — speaking and read-aloud work here"
      : qualityTier === 2
        ? "Only a related voice is installed (another region of this language)"
        : "No voice for this language is installed yet — speech may fall back to English";

  const installedVoiceTags = Array.from(
    new Set((deviceCheck?.browserVoices ?? []).map((v) => v.lang))
  ).slice(0, 8);

  return (
    <div className="rounded-2xl border border-grey/60 bg-white p-4 shadow-sm">
      {/* Language pick + quality bar */}
      <div className="mb-3 flex items-center gap-2">
        <label className="text-xs font-medium text-charcoal">Speak in</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="flex-1 rounded-lg border border-grey/70 bg-white px-3 py-1.5 text-sm text-charcoal outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
        >
          {VOICE_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} className="text-black">
              {l.name} ({l.code})
            </option>
          ))}
        </select>
      </div>

      {/* Quality bar */}
      <div className="mb-3 flex items-start gap-2 rounded-lg border border-grey/60 bg-grey/50 p-3 text-sm">
        <span className="mt-0.5 shrink-0">
          {qualityTier >= 2 ? <Check size={16} className="text-lime" /> : <AlertTriangle size={16} className="text-amber-600" />}
        </span>
        <div>
          <p className="font-medium text-charcoal text-xs">Language quality bar</p>
          <p className="text-xs text-steel">{qualityLabel}</p>
          {deviceCheck?.note && (
            <p className="mt-1 text-xs text-steel">{deviceCheck.note}</p>
          )}
          {installedVoiceTags.length > 0 && (
            <p className="mt-1 text-xs text-steel">
              Installed voices: {installedVoiceTags.join(", ")}
            </p>
          )}
        </div>
      </div>

      {/* Mic */}
      <div className="flex items-center gap-3">
        <button
          onClick={listening ? stopListening : startListening}
          disabled={listening || ttsSpeaking}
          className={cn(
            "relative flex h-12 w-12 items-center justify-center rounded-full text-xl transition-all",
            listening
              ? "animate-pulse bg-red-600 text-white shadow-lg shadow-red-600/30"
              : "bg-navy text-white hover:bg-navy/90 active:scale-95",
            voiceUnavailable && "opacity-50 cursor-not-allowed"
          )}
          aria-label={listening ? "Stop listening" : "Start speaking"}
        >
          {listening ? <MicOff size={24} /> : <Mic size={24} />}
          {!listening && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-lime text-navy text-[10px] font-bold">
              1
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          {listening ? (
            <p className="text-sm font-medium text-navy">Listening…</p>
          ) : replying ? (
            <p className="text-sm text-navy">
              <Loader2 size={14} className="inline animate-spin mr-1" />
              Interpreting your brief…
            </p>
          ) : transcript ? (
            <p className="text-sm font-medium text-navy">“{transcript}”</p>
          ) : prompt ? (
            <p className="text-sm text-navy">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-steel">Prompt: </span>
              {prompt}
            </p>
          ) : (
            <p className="text-sm text-steel">Tap to speak your design brief</p>
          )}
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
          <label className="mt-1.5 flex items-center gap-2 text-xs text-steel">
            <input
              type="checkbox"
              checked={ttsEnabled}
              onChange={(e) => setTtsEnabled(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-grey/70 text-lime focus:ring-lime/60"
            />
            <span className="flex items-center gap-1">
              {ttsEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
              Read reply aloud
            </span>
          </label>
        </div>
      </div>

      {/* Tiny honesty note */}
      <p className="mt-3 text-xs text-steel leading-relaxed">
        This mic uses your browser&apos;s on-device speech engine. Speak in any of the languages
        above — the words are translated on this device into an English design prompt
        (colour, pattern, sport and number), which then drives the suggestions. If your
        device has no voice pack for that language, speech may fall back to English. Audio is
        never uploaded; only the resulting text brief is used.
      </p>
    </div>
  );
}

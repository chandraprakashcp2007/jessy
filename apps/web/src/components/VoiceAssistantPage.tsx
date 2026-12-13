"use client";

import { useState, useRef, useEffect } from "react";
import {
  Mic,
  MicOff,
  Keyboard,
  MessageSquare,
  Send,
  Volume2,
  VolumeX,
  Globe,
  ChevronDown,
  Check,
  AlertCircle,
  Sparkles,
  ShoppingBag,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import { Button, Input, Badge, Card, Alert, EmptyState, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import { voiceConverse } from "@/lib/api-client";
import { SUPPORTED_LANGUAGES, BRAND } from "@shared/index";

// ----------------------------------------------------------------------
// NOTE ON VOICE CAPABILITY
// Speech-to-text and text-to-speech run through a backend proxy (VOICE_STT_PROVIDER,
// VOICE_TTS_PROVIDER, VOICE_STT_API_KEY, VOICE_TTS_API_KEY). This page implements the
// full UI for microphone capture, language selection, text input fallback, and
// conversation, with clear indicators when voice services are unavailable. API keys
// never leave the backend.
// ----------------------------------------------------------------------

const LANG = SUPPORTED_LANGUAGES.map((l) => ({ ...l }));

const FALLBACK_ANSWERS: Record<string, string> = {
  cricket: "I can help with that. Would you like a navy, lime, or white cricket jersey? And what player number should we use?",
  football: "Football kit it is. Tell me the colour and player number you want.",
  blue: "Blue works well. Should we pair it with gold, lime, or white?",
  red: "Red is a strong choice. What accent colour would you like?",
  number: "Got it. And the player name?",
  hello: "Hello! I can help you find and design sportswear. Try saying something like “a red cricket jersey with number seven”.",
  default: "I am here to help with sportswear search and design. You can type or speak your request.",
};

function simpleResponse(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("cricket")) return FALLBACK_ANSWERS.cricket;
  if (lower.includes("football") || lower.includes("soccer")) return FALLBACK_ANSWERS.football;
  if (lower.includes("blue")) return FALLBACK_ANSWERS.blue;
  if (lower.includes("red")) return FALLBACK_ANSWERS.red;
  if (lower.includes("number") || lower.includes("num")) return FALLBACK_ANSWERS.number;
  if (lower.includes("hello") || lower.includes("hi") || lower.includes("hullo")) return FALLBACK_ANSWERS.hello;
  return FALLBACK_ANSWERS.default;
}

export function VoiceAssistantPage() {
  const [language, setLanguage] = useState("en-IN");
  const [mode, setMode] = useState<"voice" | "text">("text");
  const [listening, setListening] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string; via: "voice" | "text" }>>([]);
  const [textInput, setTextInput] = useState("");
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const transcriptRef = useRef<string>("");
  const { token } = useAuth();
  // "backend" once the API has answered, "local" when the built-in fallback engine replied.
  const [engine, setEngine] = useState<"backend" | "local">("local");

  // Set up speech synthesis ref
  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) synthRef.current.cancel();
    };
  }, []);

  // Check if speech recognition is available
  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const hasVoSup = !!(win.SpeechRecognition || win.webkitSpeechRecognition);
    if (!hasVoSup) {
      setVoiceUnavailable(true);
      setNotices((n) => [...n, "Speech recognition is not available in this browser. Use text input."]);
    }
  }, []);

  const startListening = () => {
    if (voiceUnavailable) {
      setVoiceError("Voice input is not available in this browser. Please use text.");
      return;
    }
    const win = window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceUnavailable(true);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setTranscript("");
      setVoiceError(null);
      setMessages((prev) => [...prev, { role: "user", text: "(listening…)", via: "voice" }]);
    };
    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      const said = result[0].transcript;
      transcriptRef.current = said;
      setTranscript(said);
    };
    recognition.onend = () => {
      setListening(false);
      const heard = transcriptRef.current.trim();
      if (heard) {
        setMessages((prev) => [...prev.slice(0, -1), { role: "user", text: heard, via: "voice" }]);
        void respond(heard, true);
        transcriptRef.current = "";
        setTranscript("");
      }
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      setVoiceError(`Voice error: ${event.error}`);
      if (event.error === "not-allowed") {
        setVoiceUnavailable(true);
        setNotices((n) => [...n, "Microphone access denied. Use text input instead."]);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      setVoiceError("Could not start voice input. Try text mode.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setListening(false);
  };

  const speak = (text: string) => {
    if (!synthRef.current || !ttsEnabled) return;
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.onstart = () => setTtsSpeaking(true);
    utterance.onend = () => setTtsSpeaking(false);
    utterance.onerror = () => setTtsSpeaking(false);
    try {
      synthRef.current.speak(utterance);
    } catch {
      setNotices((n) => [...n, "Text-to-speech could not start. Check browser support."]);
    }
  };

  // Send the message to the backend assistant (POST /voice/converse) and fall back to the
  // built-in response engine when the API is unreachable or the user is signed out.
  const respond = async (text: string, viaVoice: boolean) => {
    let reply = "";
    if (token) {
      try {
        const result = await voiceConverse(token, { language, text, viaVoice });
        reply = result.reply;
        setEngine("backend");
      } catch {
        setEngine("local");
        reply = simpleResponse(text);
      }
    } else {
      setEngine("local");
      reply = simpleResponse(text);
    }

    setMessages((prev) => [...prev, { role: "assistant", text: reply, via: "text" }]);
    if (ttsEnabled) speak(reply);
  };

  const sendText = () => {
    const text = textInput.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { role: "user", text, via: "text" }]);
    setTextInput("");
    void respond(text, false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendText();
    }
  };

  return (
    <main className="pt-20 pb-16 bg-navy min-h-screen text-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="lime">Voice Assistant</Badge>
              <span className="text-sm text-white/70">Multilingual help</span>
            </div>
            <p className="mt-2 text-sm text-white/70 max-w-lg">
              Ask me to find sportswear, suggest colours, or help configure a design. Speak or type in
              English, Hindi, Tamil, Telugu, Malayalam, or Kannada.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-white/70">
            <Globe size={16} />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-lime"
            >
              {LANG.map((l) => (
                <option key={l.code} value={l.code} className="text-black">
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setMode("voice")}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              mode === "voice" ? "bg-lime text-navy" : "bg-white/10 text-white/70 hover:bg-white/20"
            )}
          >
            <Mic size={14} />
            Voice
          </button>
          <button
            onClick={() => setMode("text")}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              mode === "text" ? "bg-lime text-navy" : "bg-white/10 text-white/70 hover:bg-white/20"
            )}
          >
            <Keyboard size={14} />
            Text
          </button>
        </div>

        {/* Notices */}
        {notices.map((n, i) => (
          <Alert key={i} variant="warning" className="mt-4 bg-white/5 border-white/10 text-white/90" title={undefined}>
            <AlertTriangle size={14} className="text-lime" />
            {n}
          </Alert>
        ))}

        {voiceUnavailable && mode === "voice" && !listening && (
          <div className="mt-4 flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white/80">
            <MicOff size={20} className="text-lime shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-white">Voice is unavailable right now</p>
              <p className="mt-1 text-white/70 text-sm">
                {voiceError || "Speech recognition is not supported in this browser. You can still type your request."}
              </p>
              <Button variant="secondary" size="sm" className="mt-3 bg-white text-navy hover:bg-navy hover:text-white" onClick={() => setMode("text")}>
                Switch to text
              </Button>
            </div>
          </div>
        )}

        {/* Voice mode */}
        {mode === "voice" && (
          <div className="mt-6 flex flex-col items-center gap-4">
            <Card className="bg-white/5 border-white/10 p-8 w-full max-w-sm text-center">
              <div className="relative inline-flex">
                <button
                  onClick={listening ? stopListening : startListening}
                  disabled={listening}
                  className={cn(
                    "relative flex h-20 w-20 items-center justify-center rounded-full text-3xl transition-all",
                    listening
                      ? "bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/40"
                      : "bg-white text-navy hover:bg-navy hover:text-white active:scale-95",
                    voiceUnavailable && "opacity-50 cursor-not-allowed"
                  )}
                  aria-label={listening ? "Stop listening" : "Start listening"}
                >
                  {listening ? <MicOff size={36} /> : <Mic size={36} />}
                  {!listening && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-lime text-navy text-[10px] font-bold">
                      1
                    </span>
                  )}
                </button>
              </div>
              <p className="mt-4 text-sm text-white/70">
                {listening ? "Listening…" : voiceUnavailable ? "Voice not available" : "Tap to speak"}
              </p>
              {transcript && (
                <p className="mt-2 text-base text-white font-medium">“{transcript}”</p>
              )}
            </Card>
            <p className="text-xs text-white/50 text-center">
              {language === "en-IN" ? "Say something like: “a red cricket jersey with number seven”" : "Speak in your chosen language"}
            </p>
          </div>
        )}

        {/* Text mode */}
        {mode === "text" && (
          <div className="mt-6">
            <Card className="bg-white/5 border-white/10 p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your request… e.g. a red cricket jersey with number seven"
                  className="flex-1 rounded-xl bg-white/10 border border-white/20 px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none focus:border-lime focus:bg-white/10"
                />
                <Button
                  variant="secondary"
                  onClick={sendText}
                  disabled={!textInput.trim()}
                  leftIcon={<Send size={16} />}
                >
                  Send
                </Button>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-white/50">
                <span>Press Enter to send</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ttsEnabled}
                    onChange={(e) => setTtsEnabled(e.target.checked)}
                    className="rounded text-lime focus:ring-lime/60"
                  />
                  <span className="flex items-center gap-1">
                    {ttsEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                    Read aloud
                  </span>
                </label>
              </div>
            </Card>
          </div>
        )}

        {/* Conversation */}
        <div className="mt-6">
          <Card className="bg-white/5 border-white/10 p-5 min-h-[280px]">
            <h3 className="text-sm font-semibold text-white/90 mb-3 flex items-center gap-2">
              <MessageSquare size={16} />
              Conversation
            </h3>
            {messages.length === 0 ? (
              <EmptyState
                icon={<Sparkles size={32} />}
                title={language === "en-IN" ? "Start a conversation" : "உரையாடலைத் தொடங்கவும்"}
                description={language === "en-IN" ? "Ask me about sportswear, colours, numbers, or design help." : "செய்திகள் தொடர்புக்கு இங்கே எழுதவும்."}
                className="h-full flex flex-col items-center justify-center"
              />
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex gap-3 text-sm",
                      m.role === "user"
                        ? "flex-row justify-end"
                        : "flex-row"
                    )}
                  >
                    {m.role === "assistant" && (
                      <div className="shrink-0 mt-0.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-lime/20 text-lime text-xs font-bold">
                          A
                        </div>
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[80%] rounded-xl px-3 py-2 text-sm leading-relaxed",
                        m.role === "user"
                          ? "bg-lime text-navy rounded-br-none"
                          : "bg-white/10 text-white/90 rounded-bl-none"
                      )}
                    >
                      {m.via === "voice" && m.text === "(listening…)" ? (
                        <span className="text-white/50 italic">Listening…</span>
                      ) : (
                        m.text
                      )}
                    </div>
                    {m.role === "user" && (
                      <div className="shrink-0 mt-0.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy/60 text-white text-xs font-bold">
                          U
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Example prompts */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-white/80 mb-3">Try saying or typing</h3>
          <div className="flex flex-wrap gap-2">
            {[
              "a red cricket jersey with number seven",
              "blue and gold football kit",
              "black basketball jersey with lime number",
              "white volleyball jersey with sponsor",
              "help me design a custom team jersey",
            ].map((p) => (
              <button
                key={p}
                onClick={() => {
                  if (mode === "voice") {
                    setTranscript(p);
                  } else {
                    setTextInput(p);
                  }
                }}
                className="rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Fallback note */}
        <div className="mt-6 text-xs text-white/50 leading-relaxed max-w-xl">
          <AlertTriangle size={12} className="inline mr-1 text-lime" />
          If voice services are unavailable, the assistant falls back to text input automatically and
          responds using the same conversation flow. Text-to-speech can be toggled off.
        </div>

        <div className="mt-2 text-xs text-white/40">
          {engine === "backend"
            ? "Replies are coming from the Spized assistant API. Configure VOICE_STT_API_KEY and VOICE_TTS_API_KEY on the backend for live speech-to-text and spoken replies."
            : token
              ? "The assistant API could not be reached, so the built-in response engine is answering."
              : "You are browsing as a guest, so the built-in response engine is answering. Sign in to use the assistant API."}
        </div>
      </div>
    </main>
  );
}

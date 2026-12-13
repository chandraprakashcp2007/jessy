"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bot, Mic, MicOff, Send, Sparkles, Volume2, X } from "lucide-react";
import { cn } from "@/lib/ui";
import { useLocale } from "@/lib/locale-context";
import { useAuth } from "@/lib/auth-context";
import { voiceConverse } from "@/lib/api-client";
import { BRAND } from "@shared/index";

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
}

const GREETING =
  "Hi! I'm the Spized assistant. Ask me about jerseys, sizing, bulk team orders, delivery, or say what design you want.";

// Minimal offline engine so the widget still answers when the API is unreachable
// or the shopper is not signed in. The backend assistant takes over once signed in.
function localReply(input: string, locale: string): string {
  const q = input.toLowerCase();
  if (/size|fit|measure/.test(q)) {
    return "Our size guide covers chest, waist and length for every kit, plus a fit recommendation. Open the Size Guide in the footer for the full chart.";
  }
  if (/bulk|team|club|quote/.test(q)) {
    return "For 10 or more kits, request a quotation on the For Teams page. You can collect player sizes, review pricing and track production from one dashboard.";
  }
  if (/design|colour|color|jersey/.test(q)) {
    return "Describe the jersey you want — sport, colours and pattern — and the AI Design Assistant will generate concepts you can refine in the 3D studio.";
  }
  if (/deliver|ship|track|days/.test(q)) {
    return "Made-to-order kits ship in 10–14 working days; ready-made items ship in 3–5. You can track any order from the Track Order page.";
  }
  if (/return|refund|exchange/.test(q)) {
    return "Customised kits are made to order, but faulty items are replaced free within 15 days. Ready-made items can be returned unworn within 7 days.";
  }
  if (/price|cost|discount|coupon/.test(q)) {
    return "Prices are in INR and shown including GST. Use code SAVE10 at checkout for 10% off your first order.";
  }
  if (/language|hindi|tamil|telugu|kannada|malayalam/.test(q)) {
    return "You can switch the storefront language from the globe menu in the header or the language selector here. Voice input follows the same language.";
  }
  if (locale !== "en-IN") {
    return "I can help with sizing, bulk team orders, delivery and jersey design. Tell me which one you need.";
  }
  return "I can help with sizing, bulk team orders, delivery, returns, and jersey design. What would you like to do?";
}

export function AssistantWidget() {
  const { locale, setLocale, languages } = useLocale();
  const { token } = useAuth();
  // In the studio the 3D viewer's toolbar sits at the bottom of a phone screen; keep the
  // launcher clear of it.
  const lifted = usePathname()?.startsWith("/design-studio");
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [showLang, setShowLang] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: "assistant", text: GREETING },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const nextId = useRef(2);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // nothing to clean up
      }
    };
  }, []);

  const push = (role: Message["role"], text: string) => {
    setMessages((prev) => [...prev, { id: nextId.current++, role, text }]);
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    push("user", text);
    setInput("");
    setBusy(true);
    try {
      if (token) {
        const res = await voiceConverse(token, { language: locale, text });
        push("assistant", res.reply);
      } else {
        push("assistant", localReply(text, locale));
      }
    } catch {
      push("assistant", localReply(text, locale));
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      push(
        "assistant",
        "Voice input is not supported in this browser. You can type your question instead."
      );
      return;
    }
    const recognition = new SR();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) void send(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={cn(
            "fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-xl transition-transform hover:scale-105",
            lifted ? "bottom-32 sm:bottom-5" : "bottom-5"
          )}
          style={{ backgroundColor: BRAND.navy, color: BRAND.lime }}
          aria-label="Open the Spized AI assistant"
        >
          <Sparkles size={24} />
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-40 flex w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-grey/40 bg-white shadow-2xl">
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ backgroundColor: BRAND.navy }}
          >
            <div className="flex items-center gap-2 text-white">
              <Bot size={18} style={{ color: BRAND.lime }} />
              <div>
                <p className="text-sm font-semibold leading-tight">Spized Assistant</p>
                <p className="text-[11px] text-white/60">
                  {token ? "AI assistant" : "Demo assistant"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowLang((v) => !v)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                aria-label="Change assistant language"
              >
                <span className="text-xs font-semibold">{locale.slice(0, 2).toUpperCase()}</span>
              </button>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
                aria-label="Close assistant"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {showLang && (
            <div className="flex flex-wrap gap-1 border-b border-grey/20 bg-light-grey px-3 py-2">
              {languages.map((l) => (
                <button
                  key={l.code}
                  onClick={() => {
                    setLocale(l.code);
                    setShowLang(false);
                  }}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                    l.code === locale
                      ? "bg-navy text-white"
                      : "bg-white text-charcoal hover:bg-grey/40"
                  )}
                >
                  {l.name}
                </button>
              ))}
            </div>
          )}

          <div ref={listRef} className="max-h-80 flex-1 space-y-2 overflow-y-auto p-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex gap-2",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                    m.role === "user"
                      ? "bg-navy text-white"
                      : "bg-light-grey text-charcoal"
                  )}
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.role === "assistant" && (
                    <button
                      onClick={() => speak(m.text)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-steel hover:text-navy"
                      aria-label="Read this reply aloud"
                    >
                      <Volume2 size={12} /> Read aloud
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="px-1 text-xs text-steel">Thinking…</p>}
          </div>

          <div className="border-t border-grey/20 p-2">
            <div className="flex items-end gap-1">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void send(input);
                }}
                placeholder={listening ? "Listening…" : "Ask anything…"}
                className="flex-1 rounded-xl border border-grey/40 px-3 py-2 text-sm outline-none focus:border-navy"
                aria-label="Message the assistant"
              />
              <button
                onClick={toggleMic}
                className={cn(
                  "rounded-xl p-2 transition-colors",
                  listening ? "bg-red-500 text-white" : "bg-light-grey text-charcoal hover:bg-grey/40"
                )}
                aria-label={listening ? "Stop listening" : "Speak to the assistant"}
              >
                {listening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                onClick={() => void send(input)}
                disabled={!input.trim() || busy}
                className="rounded-xl p-2 disabled:opacity-40"
                style={{ backgroundColor: BRAND.lime, color: BRAND.navy }}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-steel">
              <Link href="/ai-design" className="hover:text-navy" onClick={() => setOpen(false)}>
                AI design studio
              </Link>
              <Link
                href="/voice-assistant"
                className="hover:text-navy"
                onClick={() => setOpen(false)}
              >
                Full voice assistant
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

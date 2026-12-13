import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from "@nestjs/common";

// ----------------------------------------------------------------------
// Voice Assistant — backend proxy
// Speech-to-text (VOICE_STT_PROVIDER, VOICE_STT_API_KEY) and
// text-to-speech (VOICE_TTS_PROVIDER, VOICE_TTS_API_KEY) are proxied
// through the backend. API keys are never exposed to the frontend.
//
// DEMO MODE: when voice credentials are not configured, this service
// provides a deterministic text-based response engine so the UI can be
// exercised end-to-end. The frontend falls back to text input if voice
// services are unavailable.
// ----------------------------------------------------------------------

export interface VoiceResponse {
  reply: string;
  via: "text" | "voice";
  ttsAudioUrl?: string | null;
  language: string;
}

const fallbackAnswers: Record<string, string> = {
  cricket:
    "I can help with that. Would you like a navy, lime, or white cricket jersey? And what player number should we use?",
  football:
    "Football kit it is. Tell me the colour and player number you want.",
  blue: "Blue works well. Should we pair it with gold, lime, or white?",
  red: "Red is a strong choice. What accent colour would you like?",
  number: "Got it. And the player name?",
  hello:
    "Hello! I can help you find and design sportswear. Try saying something like “a red cricket jersey with number seven”.",
  default:
    "I am here to help with sportswear search and design. You can type or speak your request.",
};

@Injectable()
export class VoiceService {
  private readonly supportedLanguages: string[] = (
    process.env["VOICE_SUPPORTED_LANGUAGES"] ||
    "en-IN,hi-IN,ta-IN,te-IN,ml-IN,kn-IN,bn-IN,pa-IN,mr-IN,ur-IN,as-IN,or-IN,ta-IN,gu-IN"
  )
    .split(",")
    .map((l) => l.trim())
    .filter(Boolean);

  // Candidate languages we accept for voice input. The browser/device decides what
  // it can actually recognise; this list is the "quality bar" we ask the device to
  // verify against. It deliberately includes the Indian languages the user asked for,
  // plus English-India as the fallback.
  private readonly acceptedLanguageCodes = [
    "en-IN",
    "hi-IN",
    "ta-IN",
    "te-IN",
    "ml-IN",
    "kn-IN",
    "bn-IN",
    "pa-IN",
    "mr-IN",
    "gu-IN",
    "ur-IN",
    "as-IN",
    "or-IN",
  ];

  private sttProvider = (process.env["VOICE_STT_PROVIDER"] || "openai").toLowerCase();
  private sttApiKey = process.env["VOICE_STT_API_KEY"] || "";
  private ttsProvider = (process.env["VOICE_TTS_PROVIDER"] || "openai").toLowerCase();
  private ttsApiKey = process.env["VOICE_TTS_API_KEY"] || "";
  private sttLive = Boolean(this.sttApiKey && this.sttApiKey.trim().length > 10);
  private ttsLive = Boolean(this.ttsApiKey && this.ttsApiKey.trim().length > 10);

  async transcribe(
    language: string,
    audioBase64: string,
    mimeType: string
  ) {
    if (!this.sttLive) {
      throw new BadRequestException(
        "Speech-to-text is not configured. Set VOICE_STT_PROVIDER and VOICE_STT_API_KEY and try again, or use text input."
      );
    }
    if (!this.acceptedLanguageCodes.includes(language)) {
      throw new BadRequestException(
        `Language ${language} is not supported for voice. Supported: ${this.supportedLanguages.join(", ")}`
      );
    }

    if (!audioBase64 || !mimeType.startsWith("audio/")) {
      throw new BadRequestException("A valid audio file is required.");
    }

    // Example Whisper-style transcription call
    const body = {
      model:
        this.sttProvider === "openai" ? "whisper-1" : this.sttProvider,
      file: undefined, // in production, upload the decoded audio
      language,
    };

    try {
      const response = await fetch(
        `${this.getProviderBaseUrl(this.sttProvider)}/audio/transcriptions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${this.sttApiKey}`,
          },
          body: undefined, // build multipart in production
        }
      );

      if (!response.ok) {
        throw new InternalServerErrorException(
          `Speech-to-text failed: ${response.status}`
        );
      }

      const json = (await response.json() as any) ?? {};
      const text = json.text || json.transcription || "";
      if (!text.trim()) {
        throw new BadRequestException(
          "Could not transcribe the audio. Please try again or use text input."
        );
      }
      return text.trim();
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new InternalServerErrorException(
        "Speech-to-text is unavailable right now. Use text input instead."
      );
    }
  }

  async generateResponseText(
    userText: string,
    language: string
  ): Promise<string> {
    const lower = userText.toLowerCase();
    if (lower.includes("cricket"))
      return fallbackAnswers["cricket"];
    if (lower.includes("football") || lower.includes("soccer"))
      return fallbackAnswers["football"];
    if (lower.includes("blue")) return fallbackAnswers["blue"];
    if (lower.includes("red")) return fallbackAnswers["red"];
    if (lower.includes("number") || lower.includes("num"))
      return fallbackAnswers["number"];
    if (
      lower.includes("hello") ||
      lower.includes("hi") ||
      lower.includes("hullo")
    )
      return fallbackAnswers["hello"];
    return fallbackAnswers["default"];
  }

  async speak(text: string, language: string): Promise<string | null> {
    if (!this.ttsLive) return null;
    if (!this.acceptedLanguageCodes.includes(language)) return null;

    // Example TTS call returning an audio URL
    try {
      const response = await fetch(
        `${this.getProviderBaseUrl(this.ttsProvider)}/audio/speech`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.ttsApiKey}`,
          },
          body: JSON.stringify({
            model:
              this.ttsProvider === "openai" ? "tts-1" : this.ttsProvider,
            input: text,
            voice: "alloy",
            language,
            response_format: "url",
          }),
        }
      );

      if (!response.ok) {
        throw new InternalServerErrorException(
          `Text-to-speech failed: ${response.status}`
        );
      }

      const json = (await response.json() as any) ?? {};
      return json.url || null;
    } catch (err) {
      if (err instanceof InternalServerErrorException) throw err;
      return null;
    }
  }

  async converse(
    language: string,
    userText: string,
    viaVoice: boolean,
    audioBase64?: string,
    mimeType?: string
  ) {
    // If voice was used, optionally transcribe audio first
    let text = userText.trim();
    if (viaVoice && audioBase64 && mimeType && this.sttLive) {
      const transcribed = await this.transcribe(
        language,
        audioBase64,
        mimeType
      );
      text = transcribed;
    }

    const reply = await this.generateResponseText(text, language);

    let ttsUrl: string | null = null;
    if (this.ttsLive) {
      ttsUrl = await this.speak(reply, language);
    }

    return {
      reply,
      via: viaVoice && this.sttLive ? "voice" : "text",
      ttsAudioUrl: ttsUrl,
      language,
    } as VoiceResponse;
  }

  async getSupportedLanguages() {
    return {
      data: this.supportedLanguages,
      acceptedForVoice: this.acceptedLanguageCodes,
      fallbackMode:
        !this.sttLive || !this.ttsLive ? "text-only" : "full",
      sttConfigured: this.sttLive,
      ttsConfigured: this.ttsLive,
    };
  }

  // Did the browser report that it can actually recognise this language for speech input?
  // This is used by the frontend quality bar to give the user an honest "device can / cannot
  // do this language" signal before they start speaking. It is best-effort: browsers lie
  // or have no voice pack installed, so we never block speech on it — we only show the bar.
  async checkLanguageAvailability(language: string) {
    if (!this.acceptedLanguageCodes.includes(language)) {
      return {
        language,
        accepted: false,
        reason: "Not in our accepted Indian-language voice list.",
      };
    }
    // In demo mode we cannot reach a real STT service to verify, so we report the honest
    // device-side reality: the browser either has a SpeechRecognition engine for this BCP-47
    // tag or it doesn't. The frontend does its own availability probe; this endpoint is the
    // server-side policy gate.
    return {
      language,
      accepted: true,
      sttConfigured: this.sttLive,
      ttsConfigured: this.ttsLive,
      demoMode: !this.sttLive || !this.ttsLive,
      note:
        !this.sttLive || !this.ttsLive
          ? "Voice STT/TTS keys are not configured on the server; the browser's own speech engine (if it has one for this language) will be used."
          : "Server-side voice is configured; the browser will use it when available.",
    };
  }

  private getProviderBaseUrl(provider: string): string {
    if (provider === "openai") return "https://api.openai.com/v1";
    if (provider === "azure")
      return (
        (process.env["AZURE_OPENAI_ENDPOINT"] || "").replace(/\/$/, "")
      );
    return (
      process.env["AI_API_BASE_URL"] || "https://api.openai.com/v1"
    );
  }
}

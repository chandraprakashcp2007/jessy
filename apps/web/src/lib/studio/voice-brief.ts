// Multilingual voice brief → English design prompt.
//
// The studio mic records speech in the language the user picks (en-IN, hi-IN, ta-IN, …),
// so the transcript arrives in whatever script that language uses (Devanagari, Tamil,
// Telugu, Malayalam, Kannada, Bengali, Gurmukhi, Gujarati, Odia, Urdu …). The design
// suggestion engine (`suggest.ts`) matches English keywords only, so an untranslated
// transcript produced an empty "a kit" prompt and no colour/pattern/sport.
//
// This module reads the spoken words in all supported languages and rewrites them as a
// short English brief ("a red kit with a stripes pattern for cricket with number 7"),
// which is then used as the prompt for the suggestion engine. Fully on-device: no API
// key, no network, no machine-translation service.

import type { PatternId } from "./config";
import { colourHexFor } from "./suggest";

// English words that add nothing to the prompt ("a red jersey with number 7").
const BRIEF_FILLER = new Set([
  "a", "an", "the", "and", "with", "for", "of", "please", "make", "create", "design", "want",
  "need", "jersey", "jerseys", "shirt", "kit", "kits", "number", "no", "player", "team",
  "my", "me", "i", "in", "on", "to", "is", "it", "this", "that",
]);

export interface TranslatedBrief {
  /** English brief built from what was heard. Falls back to the raw transcript. */
  text: string;
  /** Kit colour hex detected in the brief. */
  colour?: string;
  /** English colour name ("red", "navy", …) detected in the brief. */
  colourName?: string;
  pattern?: PatternId;
  sport?: string;
  number?: string;
  /** True when at least one colour, pattern, sport or number was understood. */
  matched: boolean;
}

interface Entry<T> {
  value: T;
  words: string[];
}

// Indic scripts (Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada,
// Malayalam) plus Urdu's Arabic block. A native-script word only counts when it is not
// glued to a preceding letter of the same script — otherwise "हरा" (green) would match
// inside "गहरा" (dark).
const INDIC_LETTER = /[\u0600-\u06FF\u0900-\u0D7F]/;

function hasWord(text: string, word: string): boolean {
  if (/^[a-z0-9 ]+$/i.test(word)) {
    // Latin words are matched on word boundaries so "red" does not fire inside "credit".
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
  }
  const needle = word.toLowerCase();
  let from = 0;
  for (;;) {
    const at = text.indexOf(needle, from);
    if (at === -1) return false;
    const before = at > 0 ? text[at - 1] : "";
    if (!before || !INDIC_LETTER.test(before)) return true;
    from = at + 1;
  }
}

function findMatch<T>(raw: string, entries: Array<Entry<T>>): { value: T; word: string } | undefined {
  for (const entry of entries) {
    const word = entry.words.find((candidate) => hasWord(raw, candidate));
    if (word) return { value: entry.value, word };
  }
  return undefined;
}

function firstMatch<T>(raw: string, entries: Array<Entry<T>>): T | undefined {
  return findMatch(raw, entries)?.value;
}

// Order matters: the first colour that matches wins, so the more specific colours
// ("navy", "light blue") are listed before the plain ones ("blue").
const COLOURS: Array<Entry<string>> = [
  { value: "navy", words: ["navy", "midnight", "गहरा नीला", "नेवी", "कடல் நீலம்", "నేవీ", "നേവി", "ನೇವಿ", "নেভি", "نیوی"] },
  { value: "sky", words: ["sky", "light blue", "azure", "cyan", "आसमानी", "हल्का नीला", "இளநீலம்", "లేత నీలం", "ഇളം നീല", "ತಿಳಿ ನೀಲಿ", "হালকা নীল"] },
  { value: "teal", words: ["teal", "turquoise", "टील", "டீல்", "టీల్", "ടീൽ", "ಟೀಲ್"] },
  {
    value: "blue",
    words: ["blue", "नीला", "नीली", "நீலம்", "నీలం", "നീല", "ನೀಲಿ", "নীল", "ਨੀਲਾ", "વાદળી", "निळा", "نیلا", "ନୀଳ", "নীলা", "neela", "nila"],
  },
  {
    value: "green",
    words: ["green", "emerald", "हरा", "हरी", "பச்சை", "ఆకుపచ్చ", "പച്ച", "ಹಸಿರು", "সবুজ", "ਹਰਾ", "લીલો", "हिरवा", "سبز", "ସବୁଜ", "সেউজীয়া", "hara", "hari", "pachai"],
  },
  { value: "lime", words: ["lime", "neon", "volt", "fluorescent", "नीयन", "चूना हरा", "நியான்", "నియాన్", "നിയോൺ", "ನಿಯಾನ್"] },
  {
    value: "gold",
    words: ["yellow", "gold", "mustard", "पीला", "पीली", "सुनहरा", "மஞ்சள்", "పసుపు", "മഞ്ഞ", "ಹಳದಿ", "হলুদ", "ਪੀਲਾ", "પીળો", "पिवळा", "پیلا", "ହଳଦିଆ", "হালধীয়া", "peela", "pila", "manjal"],
  },
  {
    value: "orange",
    words: ["orange", "नारंगी", "ஆரஞ்சு", "నారింజ", "ഓറഞ്ച്", "ಕಿತ್ತಳೆ", "কমলা", "ਸੰਤਰੀ", "નારંગી", "नारिंगी", "نارنجی", "ନାରଙ୍ଗୀ", "কমলা"],
  },
  {
    value: "red",
    words: ["red", "crimson", "scarlet", "लाल", "சிவப்பு", "ఎరుపు", "ചുവപ്പ്", "ಕೆಂಪು", "লাল", "ਲਾਲ", "લાલ", "سرخ", "ଲାଲ", "ৰঙা", "laal", "lal", "sivappu"],
  },
  { value: "maroon", words: ["maroon", "burgundy", "wine", "मैरून", "மெரூன்", "మెరూన్", "മറൂൺ", "ಮರೂನ್", "মেরুন"] },
  { value: "pink", words: ["pink", "magenta", "गुलाबी", "இளஞ்சிவப்பு", "గులాబీ", "പിങ്ക്", "ಗುಲಾಬಿ", "গোলাপি", "ਗੁਲਾਬੀ", "ગુલાબી", "گلابی", "ଗୋଲାପୀ"] },
  { value: "purple", words: ["purple", "violet", "बैंगनी", "ஊதா", "ఊదా", "പർപ്പിൾ", "ನೇರಳೆ", "বেগুনি", "ਜਾਮਨੀ", "જાંબલી", "जांभळा", "جامنی", "ବାଇଗଣୀ"] },
  {
    value: "black",
    words: ["black", "काला", "काली", "கருப்பு", "నలుపు", "കറുപ്പ്", "ಕಪ್ಪು", "কালো", "ਕਾਲਾ", "કાળો", "काळा", "کالا", "କଳା", "ক’লা", "kaala", "karuppu"],
  },
  {
    value: "white",
    words: ["white", "सफेद", "सफ़ेद", "வெள்ளை", "తెలుపు", "വെളുപ്പ്", "വെള്ള", "വെളുത്ത", "ಬಿಳಿ", "সাদা", "ਚਿੱਟਾ", "સફેદ", "पांढरा", "سفید", "ଧଳା", "বগা", "safed", "vellai"],
  },
  { value: "grey", words: ["grey", "gray", "silver", "ग्रे", "धूसर", "சாம்பல்", "బూడిద", "ചാരനിറം", "ಬೂದು", "ধূসর", "ਸਲੇਟੀ", "ભૂખરો", "राखाडी", "سرمئی"] },
];

const SPORTS: Array<Entry<string>> = [
  {
    value: "cricket",
    words: ["cricket", "क्रिकेट", "கிரிக்கெட்", "క్రికెట్", "ക്രിക്കറ്റ്", "ಕ್ರಿಕೆಟ್", "ক্রিকেট", "ਕ੍ਰਿਕਟ", "ક્રિકેટ", "क्रिकेट", "کرکٹ", "କ୍ରିକେଟ୍", "ক্ৰিকেট"],
  },
  {
    value: "football",
    words: ["football", "soccer", "फुटबॉल", "கால்பந்து", "ఫుట్‌బాల్", "ഫുട്ബോൾ", "ಫುಟ್ಬಾಲ್", "ফুটবল", "ਫੁਟਬਾਲ", "ફૂટબોલ", "फुटबॉल", "فٹ بال", "ଫୁଟବଲ"],
  },
  {
    value: "basketball",
    words: ["basketball", "बास्केटबॉल", "கூடைப்பந்து", "బాస్కెట్‌బాల్", "ബാസ്കറ്റ്ബോൾ", "ಬ್ಯಾಸ್ಕೆಟ್‌ಬಾಲ್", "বাস্কেটবল", "ਬਾਸਕਟਬਾਲ", "બાસ્કેટબોલ"],
  },
  {
    value: "volleyball",
    words: ["volleyball", "वॉलीबॉल", "கைப்பந்து", "వాలీబాల్", "വോളിബോൾ", "ವಾಲಿಬಾಲ್", "ভলিবল", "ਵਾਲੀਬਾਲ", "વોલીબોલ"],
  },
  {
    value: "kabaddi",
    words: ["kabaddi", "कबड्डी", "கபடி", "కబడ్డీ", "കബഡി", "ಕಬಡ್ಡಿ", "কাবাডি", "ਕਬੱਡੀ", "કબડ્ડી", "कबड्डी"],
  },
  {
    value: "hockey",
    words: ["hockey", "हॉकी", "ஹாக்கி", "హాకీ", "ഹോക്കി", "ಹಾಕಿ", "হকি", "ਹਾਕੀ", "હોકી"],
  },
];

const PATTERNS: Array<Entry<PatternId>> = [
  { value: "pinstripe", words: ["pinstripe", "pin stripe", "पतली धारी", "மெல்லிய கோடு"] },
  {
    value: "stripes",
    words: ["stripes", "stripe", "striped", "lines", "lined", "धारीदार", "धारियां", "पट्टी", "கோடுகள்", "கோடு", "చారలు", "വരകൾ", "ಪಟ್ಟಿಗಳು", "ডোরাকাটা", "ਧਾਰੀਆਂ", "પટ્ટા", "पट्टे", "ধারি"],
  },
  { value: "hoops", words: ["hoops", "hoop", "horizontal bands", "गोल पट्टी", "வளையம்"] },
  { value: "chevron", words: ["chevron", "v shape", "शेवरॉन", "செவ்ரான்", "చెవ్రాన్"] },
  { value: "diagonal", words: ["diagonal", "slant", "तिरछी", "கோண"] },
  { value: "sash", words: ["sash", "band across", "पट्टा", "கச்சை"] },
  { value: "dots", words: ["dots", "dot", "polka", "बिंदु", "डॉट्स", "புள்ளிகள்", "చుక్కలు", "പുള്ളികൾ", "ಚುಕ್ಕೆಗಳು", "বিন্দু"] },
  { value: "streaks", words: ["streak", "streaks", "shard", "shards", "angular"] },
  { value: "geometric", words: ["geometric", "block pattern", "ज्यामितीय", "வடிவியல்"] },
  { value: "abstract", words: ["abstract", "अमूर्त", "சுருக்க"] },
  { value: "gradient", words: ["gradient", "fade", "ombre", "ग्रेडिएंट", "छाया"] },
  { value: "camouflage", words: ["camouflage", "camo", "army", "कैमोफ्लाज"] },
  {
    value: "solid",
    words: ["plain", "solid", "single colour", "single color", "सादा", "एक रंग", "சாதாரண", "సాదా", "ಪ್ಲೇನ್", "সাদামাটা", "ਸਾਦਾ", "સાદું", "साधा", "sada"],
  },
];

// Number words 1-10 (plus twenty) in the supported languages, for spoken digits.
const NUMBERS: Array<Entry<string>> = [
  { value: "1", words: ["एक", "ஒன்று", "ఒకటి", "ഒന്ന്", "ಒಂದು", "এক", "ਇੱਕ", "એક", "एक"] },
  { value: "2", words: ["दो", "இரண்டு", "రెండు", "രണ്ട്", "ಎರಡು", "দুই", "ਦੋ", "બે", "दोन"] },
  { value: "3", words: ["तीन", "மூன்று", "మూడు", "മൂന്ന്", "ಮೂರು", "তিন", "ਤਿੰਨ", "ત્રણ", "तीन"] },
  { value: "4", words: ["चार", "நான்கு", "నాలుగు", "നാല്", "ನಾಲ್ಕು", "চার", "ਚਾਰ", "ચાર", "चार"] },
  { value: "5", words: ["पांच", "पाँच", "ஐந்து", "ఐదు", "അഞ്ച്", "ಐದು", "পাঁচ", "ਪੰਜ", "પાંચ", "पाच"] },
  { value: "6", words: ["छह", "छः", "ஆறு", "ఆరు", "ആറ്", "ಆರು", "ছয়", "ਛੇ", "છ", "सहा"] },
  { value: "7", words: ["सात", "ஏழு", "ఏడు", "ഏഴ്", "ಏಳು", "সাত", "ਸੱਤ", "સાત", "सात"] },
  { value: "8", words: ["आठ", "எட்டு", "ఎనిమిది", "എട്ട്", "ಎಂಟು", "আট", "ਅੱਠ", "આઠ", "आठ"] },
  { value: "9", words: ["नौ", "ஒன்பது", "తొమ్మిది", "ഒമ്പത്", "ಒಂಬತ್ತು", "নয়", "ਨੌਂ", "નવ", "नऊ"] },
  { value: "10", words: ["दस", "பத்து", "పది", "പത്ത്", "ಹತ್ತು", "দশ", "ਦਸ", "દસ", "दहा"] },
  { value: "11", words: ["ग्यारह", "பதினொன்று", "పదకొండు", "പതിനൊന്ന്", "ಹನ್ನೊಂದು", "এগারো"] },
  { value: "20", words: ["बीस", "இருபது", "ఇరవై", "ഇരുപത്", "ಇಪ್ಪತ್ತು", "বিশ"] },
];

// Words that introduce a number. Without one of these we still accept spoken digits,
// but not the ambiguous "one" words below ("एक जर्सी" means "a jersey", not number 1).
const NUMBER_MARKERS = ["number", "no.", "नंबर", "नम्बर", "எண்", "నంబర్", "നമ്പർ", "ಸಂಖ್ಯೆ", "নম্বর", "નંબર", "ਨੰਬਰ", "نمبر", "ସଂଖ୍ୟା", "সংখ্যা"];
const AMBIGUOUS_ONE = ["एक", "એક", "ഒന്ന്", "ஒன்று", "ಒಂದು", "এক", "ਇੱਕ", "ఒకటి"];

/** "सात" → "7", so spoken digits work as well as typed ones. */
function spelledNumber(raw: string): string | undefined {
  const hasMarker = NUMBER_MARKERS.some((marker) => hasWord(raw, marker));
  const entries = hasMarker
    ? NUMBERS
    : NUMBERS.map((entry) => ({
        value: entry.value,
        words: entry.words.filter((word) => !AMBIGUOUS_ONE.includes(word)),
      }));
  return firstMatch(raw, entries);
}

/**
 * Turns a spoken brief in any supported language into an English design prompt plus the
 * design hint fields the studio uses. English briefs pass through unchanged when nothing
 * was recognised, so typing still behaves exactly as before.
 */
export function translateBrief(raw: string): TranslatedBrief {
  const text = (raw || "").toLowerCase().trim();
  if (!text) return { text: "", matched: false };

  const colourHit = findMatch(text, COLOURS);
  const patternHit = findMatch(text, PATTERNS);
  const sportHit = findMatch(text, SPORTS);
  const colourName = colourHit?.value;
  const pattern = patternHit?.value;
  const sport = sportHit?.value;
  const digits = text.match(/(\d{1,2})/)?.[1];
  const number = digits ?? spelledNumber(text);

  const matched = Boolean(colourName || pattern || sport || number);
  if (!matched) return { text: raw.trim(), matched: false };

  const bits: string[] = [];
  if (colourName) bits.push(`a ${colourName} kit`);
  if (pattern) bits.push(`with a ${pattern} pattern`);
  if (sport) bits.push(`for ${sport}`);
  if (number) bits.push(`with number ${number}`);

  let english = bits.join(" ");
  // Keep English words the suggestion engine understands but we did not encode
  // ("aggressive", "retro"). Words already turned into the brief are dropped, and
  // non-Latin transcripts contribute nothing here.
  const consumed = new Set(
    [colourHit?.word, patternHit?.word, sportHit?.word].filter(Boolean).map((w) => String(w).toLowerCase())
  );
  const leftover = raw
    .split(/\s+/)
    .map((w) => w.toLowerCase().replace(/[.,!?;"]/g, ""))
    .filter((w) => w && /[a-z]/i.test(w) && !consumed.has(w) && !BRIEF_FILLER.has(w));
  if (leftover.length) english += " " + leftover.join(" ");

  return {
    text: english,
    colour: colourName ? colourHexFor(colourName) ?? undefined : undefined,
    colourName,
    pattern,
    sport,
    number,
    matched: true,
  };
}

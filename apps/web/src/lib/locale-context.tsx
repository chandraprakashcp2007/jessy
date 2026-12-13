"use client";

// Regional language support for the Spized India storefront.
// The chosen language is persisted in localStorage and applied to <html lang>.
// Translations cover the shared storefront chrome (navigation, cart, account).
// Product copy, legal pages, and support articles remain in English until a
// content translation service is wired up — see docs/ai-voice-integration.md.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "@shared/index";
import { EXTRA_DICTIONARIES } from "./locale-extra";

export type Locale = "en-IN" | "hi-IN" | "ta-IN" | "te-IN" | "ml-IN" | "kn-IN";

type Dictionary = Record<string, string>;

const en: Dictionary = {
  "nav.home": "Home",
  "nav.shop": "Shop",
  "nav.cricket": "Cricket",
  "nav.football": "Football",
  "nav.designStudio": "Design Studio",
  "nav.threeD": "3D Configurator",
  "nav.forTeams": "For Teams",
  "nav.forOrganisations": "For Organisations",
  "nav.aiDesign": "AI Design",
  "nav.voice": "Voice Assistant",
  "nav.live": "Live",
  "action.search": "Search",
  "action.account": "Account",
  "action.cart": "Cart",
  "action.wishlist": "Wishlist",
  "action.language": "Language",
  "action.signIn": "Sign in",
  "action.signOut": "Sign out",
  "action.shopNow": "Shop now",
  "action.addToCart": "Add to cart",
  "action.viewCart": "View cart",
  "action.send": "Send",
  "action.readAloud": "Read aloud",
  "action.startListening": "Tap to speak",
  "action.listening": "Listening…",
  "account.dashboard": "Dashboard",
  "account.orders": "My Orders",
  "account.savedDesigns": "Saved Designs",
  "account.settings": "Settings",
  "account.welcome": "Welcome back",
  "account.signInPrompt": "Sign in to manage your account",
  "search.placeholder": "Search for jerseys, kits, accessories…",
  "search.suggested": "Suggested searches",
  "search.cricketJersey": "Cricket jersey",
  "search.footballKit": "Football kit",
  "search.customJersey": "Custom jersey",
  "search.teamOrder": "Team order",
  "lang.applied": "Language set to English",
};

const hi: Dictionary = {
  "nav.home": "होम",
  "nav.shop": "शॉप",
  "nav.cricket": "क्रिकेट",
  "nav.football": "फुटबॉल",
  "nav.designStudio": "डिज़ाइन स्टूडियो",
  "nav.threeD": "3D कॉन्फ़िगरेटर",
  "nav.forTeams": "टीम के लिए",
  "nav.forOrganisations": "संगठन के लिए",
  "nav.aiDesign": "AI डिज़ाइन",
  "nav.voice": "वॉइस असिस्टेंट",
  "nav.live": "Live",
  "action.search": "खोजें",
  "action.account": "खाता",
  "action.cart": "कार्ट",
  "action.wishlist": "विशलिस्ट",
  "action.language": "भाषा",
  "action.signIn": "साइन इन",
  "action.signOut": "साइन आउट",
  "action.shopNow": "अभी खरीदें",
  "action.addToCart": "कार्ट में डालें",
  "action.viewCart": "कार्ट देखें",
  "action.send": "भेजें",
  "action.readAloud": "पढ़कर सुनाएँ",
  "action.startListening": "बोलने के लिए टैप करें",
  "action.listening": "सुन रहे हैं…",
  "account.dashboard": "डैशबोर्ड",
  "account.orders": "मेरे ऑर्डर",
  "account.savedDesigns": "सेव किए डिज़ाइन",
  "account.settings": "सेटिंग्स",
  "account.welcome": "वापस स्वागत है",
  "account.signInPrompt": "खाता संभालने के लिए साइन इन करें",
  "search.placeholder": "जर्सी, किट, एक्सेसरीज़ खोजें…",
  "search.suggested": "सुझाई गई खोजें",
  "search.cricketJersey": "क्रिकेट जर्सी",
  "search.footballKit": "फुटबॉल किट",
  "search.customJersey": "कस्टम जर्सी",
  "search.teamOrder": "टीम ऑर्डर",
  "lang.applied": "भाषा हिन्दी में सेट हुई",
};

const ta: Dictionary = {
  "nav.home": "முகப்பு",
  "nav.shop": "கடை",
  "nav.cricket": "கிரிக்கெட்",
  "nav.football": "கால்பந்து",
  "nav.designStudio": "வடிவமைப்பு ஸ்டுடியோ",
  "nav.threeD": "3D கட்டமைப்பு",
  "nav.forTeams": "அணிகளுக்கு",
  "nav.forOrganisations": "நிறுவனங்களுக்கு",
  "nav.aiDesign": "AI வடிவமைப்பு",
  "nav.voice": "குரல் உதவியாளர்",
  "nav.live": "Live",
  "action.search": "தேடு",
  "action.account": "கணக்கு",
  "action.cart": "கார்ட்",
  "action.wishlist": "விருப்பப் பட்டியல்",
  "action.language": "மொழி",
  "action.signIn": "உள்நுழை",
  "action.signOut": "வெளியேறு",
  "action.shopNow": "இப்போது வாங்க",
  "action.addToCart": "கார்ட்டில் சேர்",
  "action.viewCart": "கார்ட்டைப் பார்",
  "action.send": "அனுப்பு",
  "action.readAloud": "சத்தமாக படி",
  "action.startListening": "பேச தட்டவும்",
  "action.listening": "கேட்டுக்கொண்டிருக்கிறது…",
  "account.dashboard": "டாஷ்போர்டு",
  "account.orders": "எனது ஆர்டர்கள்",
  "account.savedDesigns": "சேமித்த வடிவமைப்புகள்",
  "account.settings": "அமைப்புகள்",
  "account.welcome": "மீண்டும் வருக",
  "account.signInPrompt": "கணக்கை நிர்வகிக்க உள்நுழையவும்",
  "search.placeholder": "ஜெர்சி, கிட், துணைப் பொருட்களைத் தேடுங்கள்…",
  "search.suggested": "பரிந்துரைக்கப்பட்ட தேடல்கள்",
  "search.cricketJersey": "கிரிக்கெட் ஜெர்சி",
  "search.footballKit": "கால்பந்து கிட்",
  "search.customJersey": "தனிப்பயன் ஜெர்சி",
  "search.teamOrder": "அணி ஆர்டர்",
  "lang.applied": "மொழி தமிழில் அமைக்கப்பட்டது",
};

const te: Dictionary = {
  "nav.home": "హోమ్",
  "nav.shop": "షాప్",
  "nav.cricket": "క్రికెట్",
  "nav.football": "ఫుట్‌బాల్",
  "nav.designStudio": "డిజైన్ స్టూడియో",
  "nav.threeD": "3D కాన్ఫిగరేటర్",
  "nav.forTeams": "జట్ల కోసం",
  "nav.forOrganisations": "సంస్థల కోసం",
  "nav.aiDesign": "AI డిజైన్",
  "nav.voice": "వాయిస్ అసిస్టెంట్",
  "nav.live": "Live",
  "action.search": "వెతకండి",
  "action.account": "ఖాతా",
  "action.cart": "కార్ట్",
  "action.wishlist": "విష్‌లిస్ట్",
  "action.language": "భాష",
  "action.signIn": "సైన్ ఇన్",
  "action.signOut": "సైన్ అవుట్",
  "action.shopNow": "ఇప్పుడే కొనండి",
  "action.addToCart": "కార్ట్‌కు జోడించు",
  "action.viewCart": "కార్ట్ చూడండి",
  "action.send": "పంపండి",
  "action.readAloud": "బయటకు చదవండి",
  "action.startListening": "మాట్లాడటానికి నొక్కండి",
  "action.listening": "వినిపిస్తోంది…",
  "account.dashboard": "డాష్‌బోర్డ్",
  "account.orders": "నా ఆర్డర్లు",
  "account.savedDesigns": "సేవ్ చేసిన డిజైన్లు",
  "account.settings": "సెట్టింగ్‌లు",
  "account.welcome": "మళ్లీ స్వాగతం",
  "account.signInPrompt": "ఖాతా నిర్వహించడానికి సైన్ ఇన్ చేయండి",
  "search.placeholder": "జెర్సీలు, కిట్లు, యాక్సెసరీలు వెతకండి…",
  "search.suggested": "సూచించిన శోధనలు",
  "search.cricketJersey": "క్రికెట్ జెర్సీ",
  "search.footballKit": "ఫుట్‌బాల్ కిట్",
  "search.customJersey": "కస్టమ్ జెర్సీ",
  "search.teamOrder": "జట్టు ఆర్డర్",
  "lang.applied": "భాష తెలుగులో సెట్ చేయబడింది",
};

const ml: Dictionary = {
  "nav.home": "ഹോം",
  "nav.shop": "ഷോപ്പ്",
  "nav.cricket": "ക്രിക്കറ്റ്",
  "nav.football": "ഫുട്ബോൾ",
  "nav.designStudio": "ഡിസൈൻ സ്റ്റുഡിയോ",
  "nav.threeD": "3D കോൺഫിഗറേറ്റർ",
  "nav.forTeams": "ടീമുകൾക്കായി",
  "nav.forOrganisations": "സംഘടനകൾക്കായി",
  "nav.aiDesign": "AI ഡിസൈൻ",
  "nav.voice": "വോയ്സ് അസിസ്റ്റന്റ്",
  "nav.live": "Live",
  "action.search": "തിരയുക",
  "action.account": "അക്കൗണ്ട്",
  "action.cart": "കാർട്ട്",
  "action.wishlist": "വിഷ്‌ലിസ്റ്റ്",
  "action.language": "ഭാഷ",
  "action.signIn": "സൈൻ ഇൻ",
  "action.signOut": "സൈൻ ഔട്ട്",
  "action.shopNow": "ഇപ്പോൾ വാങ്ങുക",
  "action.addToCart": "കാർട്ടിലേക്ക് ചേർക്കുക",
  "action.viewCart": "കാർട്ട് കാണുക",
  "action.send": "അയയ്ക്കുക",
  "action.readAloud": "ഉറക്കെ വായിക്കുക",
  "action.startListening": "സംസാരിക്കാൻ ടാപ്പ് ചെയ്യുക",
  "action.listening": "കേൾക്കുന്നു…",
  "account.dashboard": "ഡാഷ്ബോർഡ്",
  "account.orders": "എന്റെ ഓർഡറുകൾ",
  "account.savedDesigns": "സേവ് ചെയ്ത ഡിസൈനുകൾ",
  "account.settings": "ക്രമീകരണങ്ങൾ",
  "account.welcome": "വീണ്ടും സ്വാഗതം",
  "account.signInPrompt": "അക്കൗണ്ട് കൈകാര്യം ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യുക",
  "search.placeholder": "ജേഴ്സികൾ, കിറ്റുകൾ, ആക്സസറികൾ തിരയുക…",
  "search.suggested": "നിർദ്ദേശിച്ച തിരയലുകൾ",
  "search.cricketJersey": "ക്രിക്കറ്റ് ജേഴ്സി",
  "search.footballKit": "ഫുട്ബോൾ കിറ്റ്",
  "search.customJersey": "കസ്റ്റം ജേഴ്സി",
  "search.teamOrder": "ടീം ഓർഡർ",
  "lang.applied": "ഭാഷ മലയാളത്തിൽ സെറ്റ് ചെയ്തു",
};

const kn: Dictionary = {
  "nav.home": "ಮುಖಪುಟ",
  "nav.shop": "ಅಂಗಡಿ",
  "nav.cricket": "ಕ್ರಿಕೆಟ್",
  "nav.football": "ಫುಟ್‌ಬಾಲ್",
  "nav.designStudio": "ವಿನ್ಯಾಸ ಸ್ಟುಡಿಯೋ",
  "nav.threeD": "3D ಕಾನ್ಫಿಗರೇಟರ್",
  "nav.forTeams": "ತಂಡಗಳಿಗೆ",
  "nav.forOrganisations": "ಸಂಸ್ಥೆಗಳಿಗೆ",
  "nav.aiDesign": "AI ವಿನ್ಯಾಸ",
  "nav.voice": "ಧ್ವನಿ ಸಹಾಯಕ",
  "nav.live": "Live",
  "action.search": "ಹುಡುಕಿ",
  "action.account": "ಖಾತೆ",
  "action.cart": "ಕಾರ್ಟ್",
  "action.wishlist": "ವಿಶ್‌ಲಿಸ್ಟ್",
  "action.language": "ಭಾಷೆ",
  "action.signIn": "ಸೈನ್ ಇನ್",
  "action.signOut": "ಸೈನ್ ಔಟ್",
  "action.shopNow": "ಈಗ ಖರೀದಿಸಿ",
  "action.addToCart": "ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ",
  "action.viewCart": "ಕಾರ್ಟ್ ನೋಡಿ",
  "action.send": "ಕಳುಹಿಸಿ",
  "action.readAloud": "ಗಟ್ಟಿಯಾಗಿ ಓದಿ",
  "action.startListening": "ಮಾತನಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ",
  "action.listening": "ಕೇಳುತ್ತಿದೆ…",
  "account.dashboard": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
  "account.orders": "ನನ್ನ ಆರ್ಡರ್‌ಗಳು",
  "account.savedDesigns": "ಉಳಿಸಿದ ವಿನ್ಯಾಸಗಳು",
  "account.settings": "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
  "account.welcome": "ಮತ್ತೆ ಸ್ವಾಗತ",
  "account.signInPrompt": "ಖಾತೆ ನಿರ್ವಹಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ",
  "search.placeholder": "ಜೆರ್ಸಿ, ಕಿಟ್, ಪರಿಕರಗಳನ್ನು ಹುಡುಕಿ…",
  "search.suggested": "ಸೂಚಿಸಿದ ಹುಡುಕಾಟಗಳು",
  "search.cricketJersey": "ಕ್ರಿಕೆಟ್ ಜೆರ್ಸಿ",
  "search.footballKit": "ಫುಟ್‌ಬಾಲ್ ಕಿಟ್",
  "search.customJersey": "ಕಸ್ಟಮ್ ಜೆರ್ಸಿ",
  "search.teamOrder": "ತಂಡದ ಆರ್ಡರ್",
  "lang.applied": "ಭಾಷೆ ಕನ್ನಡಕ್ಕೆ ಹೊಂದಿಸಲಾಗಿದೆ",
};

const DICTIONARIES: Record<Locale, Dictionary> = {
  "en-IN": en,
  "hi-IN": hi,
  "ta-IN": ta,
  "te-IN": te,
  "ml-IN": ml,
  "kn-IN": kn,
};

export const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((l) => ({
  code: l.code as Locale,
  name: l.name,
  short: l.name.slice(0, 2),
}));

const STORAGE_KEY = "spized.locale";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
  languages: typeof LANGUAGE_OPTIONS;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LANGUAGE as Locale,
  setLocale: () => {},
  t: (key: string) => en[key] ?? key,
  languages: LANGUAGE_OPTIONS,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LANGUAGE as Locale);

  // Restore the saved language on first mount.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && saved in DICTIONARIES) {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the session still works.
    }
  }, []);

  // Fallback chain: selected language -> its extra keys -> English -> the key itself.
  // A missing translation therefore shows readable English, never "undefined".
  const t = useCallback(
    (key: string) =>
      DICTIONARIES[locale]?.[key] ??
      EXTRA_DICTIONARIES[locale]?.[key] ??
      en[key] ??
      EXTRA_DICTIONARIES["en-IN"]?.[key] ??
      key,
    [locale]
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, languages: LANGUAGE_OPTIONS }),
    [locale, setLocale, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

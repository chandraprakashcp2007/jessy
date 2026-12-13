import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    // Shared UI primitives live here; without this glob their classes
    // (icon padding, sizes) were never generated.
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#101B2D",
          50: "#e6e9ef",
          100: "#c2c8d7",
          200: "#9eaebd",
          300: "#7a849c",
          400: "#565b76",
          500: "#3d4457",
          600: "#2a3248",
          700: "#1a213a",
          800: "#101b2d",
          900: "#060f1f",
        },
        lime: {
          DEFAULT: "#C8F000",
          50: "#fdfae6",
          100: "#fbf4b8",
          200: "#f7ed8b",
          300: "#f3e65e",
          400: "#efea33",
          500: "#c8f000",
          600: "#a3c500",
          700: "#7d9a00",
          800: "#576f00",
          900: "#2c4400",
        },
        charcoal: {
          DEFAULT: "#242B35",
          50: "#eef0f3",
          100: "#d7dce2",
          200: "#aeb3bd",
          300: "#868c99",
          400: "#5e6471",
          500: "#3e4552",
          600: "#2f3642",
          700: "#242b35",
          800: "#171b25",
          900: "#0a0e14",
        },
        // Premium sport-tech palette used by the shell (navigation, homepage, studio).
        ink: {
          DEFAULT: "#07080B",
          900: "#05060A",
          800: "#07080B",
          700: "#0B0D12",
          600: "#12151C",
          500: "#1A1E27",
        },
        volt: {
          DEFAULT: "#CCFF00",
          soft: "#E4FF7A",
          deep: "#9CC200",
        },
        // Readable body/label text on white and light surfaces.
        // (`grey` stays the light surface colour: bg-grey, border-grey.)
        steel: {
          DEFAULT: "#5B6472",
          50: "#f5f6f8",
          100: "#e8eaee",
          200: "#d2d6dd",
          300: "#b3b9c4",
          400: "#8b93a1",
          500: "#6b7280",
          600: "#5b6472",
          700: "#474e5a",
          800: "#333943",
          900: "#1f242c",
        },
        // `bg-light-grey` was used across the app but never defined, so those panels
        // rendered transparent. Keep it as the documented page background.
        "light-grey": "#F4F5F7",
        grey: {
          DEFAULT: "#F4F5F7",
          50: "#f9fafb",
          100: "#f4f5f7",
          200: "#e5e7eb",
          300: "#d1d5db",
          400: "#9ca3af",
          500: "#6b7280",
          600: "#4b5563",
          700: "#374151",
          800: "#1f2937",
          900: "#111827",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
        display: ["Archivo", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      letterSpacing: {
        tightest: "-0.055em",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(204,255,0,0.22), 0 18px 60px -18px rgba(204,255,0,0.45)",
        lift: "0 30px 80px -40px rgba(0,0,0,0.75)",
        inset: "inset 0 1px 0 0 rgba(255,255,255,0.06)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) both",
        marquee: "marquee 32s linear infinite",
        float: "float 7s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
        "pulse-ring": "pulse-ring 2.4s ease-out infinite",
        "spin-slow": "spin-slow 26s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;

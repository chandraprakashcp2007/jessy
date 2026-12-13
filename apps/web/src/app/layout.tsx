import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { LocaleProvider } from "@/lib/locale-context";
import { AssistantWidget } from "@/components/AssistantWidget";

export const metadata: Metadata = {
  title: "Spized India — Premium Custom Sportswear",
  description:
    "Design custom jerseys in a live 3D studio, shop match-ready sportswear, and order for teams and organisations across India.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%23101B2D'/><text x='6' y='24' font-size='22' font-weight='900' fill='%23C8F000'>S</text></svg>",
  },
};

export const viewport: Viewport = {
  themeColor: "#07080B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="bg-ink-900 font-sans text-white antialiased">
        <LocaleProvider>
          <AuthProvider>
            <div className="site-dark">{children}</div>
            <AssistantWidget />
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}

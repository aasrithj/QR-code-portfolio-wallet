import type { Metadata, Viewport } from "next";
import { Archivo, Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import { asset } from "@/lib/asset";
import "./globals.css";

/** Outfit is the site font. Archivo's expanded width is only for the name and the swapping role. */
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${CARD.name} · Digital Card`,
  description: `${CARD.role}. ${CARD.tagline}. Projects, socials and wallet pass.`,
  icons: { icon: asset("/logo.png?v=4"), apple: asset("/apple-icon.png?v=3") },
  appleWebApp: { capable: true, title: CARD.name, statusBarStyle: "black-translucent" },
  openGraph: {
    title: CARD.name,
    description: `${CARD.role} · ${CARD.tagline}`,
    url: SITE_URL,
    images: ["/images/aasrith.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#040306",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${archivo.variable}`}>
      <body>{children}</body>
    </html>
  );
}

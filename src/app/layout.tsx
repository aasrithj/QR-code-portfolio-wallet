import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CARD } from "@/config/card";
import { SITE_URL } from "@/config/links";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${CARD.name} · Digital Card`,
  description: `${CARD.role}. ${CARD.tagline}. Projects, socials and wallet pass.`,
  icons: { icon: "/icon.png", apple: "/apple-icon.png" },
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

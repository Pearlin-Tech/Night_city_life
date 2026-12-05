import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITE_META } from "@/data/site";
import "./globals.css";

const dmSerifDisplay = localFont({
  src: "./fonts/dm-serif-display-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-display",
});

const manrope = localFont({
  src: "./fonts/manrope-latin-variable.woff2",
  weight: "400 600",
  style: "normal",
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: SITE_META.title,
  description: SITE_META.description,
  openGraph: {
    title: SITE_META.title,
    description: SITE_META.description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_META.title,
    description: SITE_META.description,
  },
  // Canonical URL will be added once the live domain is confirmed (Phase 5).
};

export const viewport: Viewport = {
  themeColor: "#060d18",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSerifDisplay.variable} ${manrope.variable}`}
    >
      {/* suppressHydrationWarning prevents false hydration errors when browser extensions inject attributes onto body */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

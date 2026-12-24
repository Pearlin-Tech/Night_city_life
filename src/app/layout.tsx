import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({ src: "./fonts/dm-serif-display-latin.woff2", variable: "--font-display", display: "swap" });
const sans = localFont({ src: "./fonts/manrope-latin-variable.woff2", weight: "400 600", variable: "--font-sans", display: "swap" });

const title = "Night City Life: The Lantern Hours";
const description =
  "An interactive 3D story city. Walk a rain-lit street, enter twelve floors with twelve stories, photograph hidden echoes and rise from rank E to S.";

export const metadata: Metadata = { title, description, openGraph: { title, description, type: "website" } };

export const viewport: Viewport = { themeColor: "#0a1030", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

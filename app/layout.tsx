import "./globals.css";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";
import { hand, marker } from "./fonts";

export const metadata: Metadata = {
  title: "Julian Sanchez",
  description: "Personal website for Julian Sanchez.",
};

export const viewport: Viewport = { themeColor: "#2b3444" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${marker.variable} ${hand.variable}`}>
      <body>
        <main>{children}</main>
        <SpeedInsights />
        <Analytics />
        <Script src="https://cdn.jsdelivr.net/npm/preline@2.1.0/dist/preline.min.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

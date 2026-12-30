import { DynaPuff, Nunito } from "next/font/google";

import Loading from "@/components/Loading";
import { getDictionary } from "@/lib/language";
import { siteMetadata } from "@/lib/linkPreview";

import type { Viewport } from "next";

import "./globals.css";

// Headings are always 700: that weight alone is 16 KB lighter than the variable font
const dynaPuff = DynaPuff({ variable: "--font-dynapuff", subsets: ["latin"], weight: "700" });

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata = siteMetadata;

/** `background` in DESIGN.md: the phone's browser bar is cream like the page. */
export const viewport: Viewport = { themeColor: "#feeee1" };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { lang, loading } = await getDictionary();

  return (
    <html className={`${dynaPuff.variable} ${nunito.variable}`} lang={lang}>
      <body className="antialiased">
        <Loading t={loading}>{children}</Loading>
      </body>
    </html>
  );
}

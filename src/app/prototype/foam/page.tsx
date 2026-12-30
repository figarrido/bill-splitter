// PROTOTYPE, throwaway: foam loading (#37), ?v=2|a|b & s=link|edit|glass, with sample data.
import { DynaPuff, Nunito, Spline_Sans_Mono } from "next/font/google";
import { notFound } from "next/navigation";

import Foam from "./Foam";
import "./foam.css";

const display = DynaPuff({ subsets: ["latin"], variable: "--f-display" });
const sans = Nunito({ subsets: ["latin"], variable: "--f-sans" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--f-mono" });

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string; s?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { v, s } = await searchParams;
  return <div className={`${display.variable} ${sans.variable} ${mono.variable}`}><Foam s={s ?? "link"} v={v ?? "a"} /></div>;
}

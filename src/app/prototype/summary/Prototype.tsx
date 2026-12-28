"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Current from "./Current";
import { VariantA1, VariantA2 } from "./VariantA";
import VariantB from "./VariantB";
import VariantC from "./VariantC";

const variants = [
  { key: "A1", name: "Barra abajo", View: VariantA1, lift: true },
  { key: "A2", name: "Monto arriba", View: VariantA2 },
  { key: "B", name: "Tu parte", View: VariantB },
  { key: "C", name: "La mesa", View: VariantC },
  { key: "0", name: "Hoy", View: Current },
];

export type ViewProps = { me: string | null; setMe: (id: string | null) => void };

export default function Prototype({ variant }: { variant: string }) {
  const router = useRouter();
  const [me, setMe] = useState<string | null>(null);
  const index = Math.max(0, variants.findIndex((v) => v.key === variant));
  const { View, key, name, lift } = variants[index];

  useEffect(() => {
    const go = (step: number) => router.replace(`?variant=${variants[(index + step + variants.length) % variants.length].key}`);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, router]);

  const step = (by: number) => router.replace(`?variant=${variants[(index + by + variants.length) % variants.length].key}`);

  return (
    <div lang="es-CL">
      <View me={me} setMe={setMe} />
      <div className={`${lift ? "bottom-24" : "bottom-4"} fixed left-1/2 z-50 flex -translate-x-1/2 items-center rounded-full bg-black text-white shadow-[0_6px_20px_rgb(0_0_0/0.45)] ring-1 ring-white/30`}>
        <button aria-label="Variante anterior" className="grid size-12 place-items-center rounded-full hover:bg-white/15" type="button" onClick={() => step(-1)}><ChevronLeft size={20} /></button>
        <span className="min-w-32 text-center text-sm font-medium">{key === "0" ? name : `${key}: ${name}`}</span>
        <button aria-label="Variante siguiente" className="grid size-12 place-items-center rounded-full hover:bg-white/15" type="button" onClick={() => step(1)}><ChevronRight size={20} /></button>
      </div>
    </div>
  );
}

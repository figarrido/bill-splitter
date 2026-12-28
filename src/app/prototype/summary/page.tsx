// PROTOTYPE, throwaway: today's summary and three variants, on ?variant=A1|A2|B|C|0, with sample data.
import { notFound } from "next/navigation";

import Prototype from "./Prototype";

export default async function Page({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { variant } = await searchParams;
  return <Prototype variant={variant ?? "A1"} />;
}

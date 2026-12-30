import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Our text styles (`type-*` in globals.css) replace each other, like Tailwind's own classes do
const twMerge = extendTailwindMerge<"type">({ extend: { classGroups: { type: [{ type: [() => true] }] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

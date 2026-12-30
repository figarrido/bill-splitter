/** Puts each value in its gap: `fill('Remove {name}', { name })`. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (gap, key: string) => String(values[key] ?? gap));
}

/** The form of a text for a count, with the count in its gap. Both languages use only these two forms for the counts here. */
export function plural(locale: string, count: number, forms: { one: string; other: string }): string {
  return fill(new Intl.PluralRules(locale).select(count) === 'one' ? forms.one : forms.other, { count });
}

/** "ana maría" is "Ana maría". */
export const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** The day it was in Chile, wherever this runs: the server's clock is hours ahead. */
export function formatDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'America/Santiago' }).format(new Date(date));
}

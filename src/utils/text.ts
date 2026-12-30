/** Puts each value in its gap: `fill('Remove {name}', { name })`. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (gap, key: string) => String(values[key] ?? gap));
}

/** The form of a text for a count, with the count in its gap. Both languages use only these two forms for the counts here. */
export function plural(locale: string, count: number, forms: { one: string; other: string }): string {
  return fill(new Intl.PluralRules(locale).select(count) === 'one' ? forms.one : forms.other, { count });
}

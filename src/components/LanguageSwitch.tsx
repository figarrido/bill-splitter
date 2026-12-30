import { setLanguage } from '@/actions/language';
import { type Dictionary } from '@/dictionaries/es';

/** Each language by its own name, whatever the page's language is. */
const LANGUAGES = { es: 'Español', en: 'English' };

export default function LanguageSwitch({ t }: { t: Dictionary }) {
  return (
    <form action={setLanguage} aria-label={t.language} className="flex justify-center gap-2">
      {Object.entries(LANGUAGES).map(([lang, name]) => (
        <button
          key={lang}
          aria-pressed={lang === t.lang}
          className="min-h-11 rounded px-3 text-sm text-zinc-600 hover:text-zinc-900 aria-pressed:font-semibold aria-pressed:text-zinc-900 aria-pressed:underline"
          lang={lang}
          name="language"
          type="submit"
          value={lang}
        >
          {name}
        </button>
      ))}
    </form>
  );
}

import { Check } from 'lucide-react';

import { setLanguage } from '@/actions/language';
import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';

/** Each language by its own name, whatever the page's language is. */
const LANGUAGES = { es: 'Español', en: 'English' };

export default function LanguageSwitch({ t }: { t: Dictionary }) {
  return (
    <form action={setLanguage} aria-label={t.language} className="mt-auto flex justify-center gap-4 pt-10">
      {Object.entries(LANGUAGES).map(([lang, name]) => (
        <Button
          key={lang}
          aria-pressed={lang === t.lang}
          className="aria-pressed:type-label aria-pressed:no-underline"
          lang={lang}
          name="language"
          type="submit"
          value={lang}
          variant="link"
        >
          {lang === t.lang ? <Check aria-hidden size={20} /> : null}
          {name}
        </Button>
      ))}
    </form>
  );
}

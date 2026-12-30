import { type Dictionary } from '@/dictionaries/es';
import { formatCurrency } from '@/utils/calculations';

interface TotalBarProps {
  total: number;
  t: Dictionary;
  /** The one pink button: what comes next. */
  children: React.ReactNode;
}

/** The bill's total and what comes next, always in reach of the thumb. */
export default function TotalBar({ total, t, children }: TotalBarProps) {
  return (
    <footer className="fixed inset-x-0 bottom-0 bg-foreground pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-background [--ring:var(--background)]">
      <div className="mx-auto flex max-w-edit items-center justify-between gap-4 px-4 max-[359px]:[&_button>svg]:hidden">
        <p aria-live="polite">
          <span className="type-small block text-bar-muted">{t.items.total}</span>
          <span className="type-share">{formatCurrency(total, t.locale)}</span>
        </p>
        {children}
      </div>
    </footer>
  );
}

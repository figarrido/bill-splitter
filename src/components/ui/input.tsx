import { ChevronDown } from 'lucide-react';

import { cn } from '@/lib/utils';

const field = [
  'type-body w-full min-w-0 rounded-lg border border-input bg-card px-3 text-card-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground',
  'aria-invalid:border-2 aria-invalid:border-destructive disabled:border-dashed disabled:bg-muted disabled:text-muted-foreground',
];

/** Its error goes under it in an `ErrorMessage`; `aria-invalid` marks the field. */
export default function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn(field, 'h-12', className)} {...props} />;
}

interface WrappingInputProps extends Omit<React.ComponentProps<'textarea'>, 'value' | 'onChange'> {
  value: string;
  onValueChange: (value: string) => void;
}

/** One line of text that wraps instead of hiding its end. Where the browser can't grow it, it scrolls. */
export function WrappingInput({ className, onValueChange, ...props }: WrappingInputProps) {
  return (
    <textarea
      className={cn(field, 'field-sizing-content block min-h-12 resize-none py-[11px] aria-invalid:px-[11px] aria-invalid:py-2.5', className)}
      rows={1}
      onChange={(e) => { onValueChange(e.target.value.replace(/\s*\n\s*/g, ' ')); }}
      {...props}
    />
  );
}

/** The browser's own list, which on a phone is the best one, dressed as a field. */
export function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <span className="relative block">
      <select className={cn(field, 'h-12 appearance-none pr-10', className)} {...props} />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-3.5 right-3" size={20} />
    </span>
  );
}

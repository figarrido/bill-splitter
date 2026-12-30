import NumberInput from '@/components/ui/number-input';
import { cn } from '@/lib/utils';

/** An amount in pesos: the $ stays put at the left, and the field grows so that no digit is cut. */
export default function PriceInput({ className, ...props }: React.ComponentProps<typeof NumberInput>) {
  return (
    <span className={cn('relative shrink-0', className)}>
      <span aria-hidden className="type-money-input pointer-events-none absolute top-3.5 left-2 text-muted-foreground">$</span>
      <NumberInput
        className="type-money-input w-26 min-w-26 pr-2 pl-6 text-right supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto"
        {...props}
      />
    </span>
  );
}

import NumberInput from '@/components/ui/number-input';
import { cn } from '@/lib/utils';

interface PriceInputProps extends React.ComponentProps<typeof NumberInput> {
  unit?: '$' | '%';
}

/**
 * An amount in pesos: the $ stays put at the left, and the field grows so that no digit is cut.
 * A percentage has its % at the right. It is the same field, so changing one for the other keeps the focus.
 */
export default function PriceInput({ className, unit = '$', ...props }: PriceInputProps) {
  return (
    <span className={cn('relative shrink-0', className)}>
      <span aria-hidden className={cn('type-money-input pointer-events-none absolute top-3.5 text-muted-foreground', unit === '$' ? 'left-2' : 'right-2')}>{unit}</span>
      <NumberInput
        className={cn(
          'type-money-input w-26 min-w-26 text-right supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto',
          unit === '$' ? 'pr-2 pl-6' : 'pr-6 pl-2',
        )}
        {...props}
      />
    </span>
  );
}

import { cn } from '@/lib/utils';

/** Its error goes under it in an `ErrorMessage`; `aria-invalid` marks the field. */
export default function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'type-body h-12 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-card-foreground transition-colors duration-150 ease-out placeholder:text-muted-foreground',
        'aria-invalid:border-2 aria-invalid:border-destructive disabled:border-dashed disabled:bg-muted disabled:text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

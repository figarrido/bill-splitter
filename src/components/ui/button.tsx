import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const solid = 'type-label min-h-12 justify-center text-center border-2 px-4 py-2';

/** Also dresses a link as a button: `<Link className={buttonVariants()} />`. */
export const buttonVariants = cva(
  'inline-flex items-center gap-2 rounded-lg transition-colors duration-150 ease-out',
  {
    variants: {
      variant: {
        /** One per screen, for the next thing to do. */
        primary: `${solid} border-foreground bg-primary text-primary-foreground hover:bg-pink-soft active:bg-pink-soft has-data-pending:bg-pink-soft`,
        secondary: `${solid} border-foreground bg-secondary text-secondary-foreground hover:bg-accent active:bg-accent`,
        destructive: `${solid} border-destructive bg-card text-destructive hover:bg-destructive hover:text-destructive-foreground active:bg-destructive active:text-destructive-foreground`,
        /** A quiet action, or a link outside a sentence. */
        link: 'type-body -mx-1 min-h-11 min-w-11 px-1 underline decoration-pink-line decoration-2 underline-offset-4 hover:decoration-foreground active:decoration-foreground has-data-pending:decoration-foreground',
        /** Only an icon: give it an `aria-label`. */
        icon: 'size-11 shrink-0 justify-center hover:bg-accent active:bg-accent',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

interface ButtonProps extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Can't be pressed, and keeps its look: say what it is doing in the label. */
  loading?: boolean;
}

export default function Button({ className, variant, loading = false, disabled, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      aria-busy={loading || undefined}
      className={cn(
        buttonVariants({ variant }),
        !loading && 'disabled:border disabled:border-dashed disabled:border-input disabled:bg-muted disabled:text-muted-foreground',
        className,
      )}
      disabled={loading || disabled}
      type={type}
      {...props}
    />
  );
}

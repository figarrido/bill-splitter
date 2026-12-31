import { cn } from '@/lib/utils';

/** On or off, at once. Its words go inside, at the left, and change with it. */
export default function Switch({ checked, className, children, ...props }: React.ComponentProps<'button'> & { checked: boolean }) {
  return (
    <button
      aria-checked={checked}
      className={cn('-mr-1 inline-flex min-h-12 items-center gap-2 rounded-lg px-1', className)}
      role="switch"
      type="button"
      {...props}
    >
      {children}
      <span
        aria-hidden
        className={cn('flex h-8 w-13 shrink-0 items-center rounded-full transition-colors duration-150 ease-out', checked ? 'justify-end border-2 border-foreground bg-pink-soft px-[3px]' : 'border border-input bg-card px-1')}
      >
        <span className="size-5.5 rounded-full bg-foreground" />
      </span>
    </button>
  );
}

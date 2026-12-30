import { cn } from '@/lib/utils';

/** One choice among several. The paddings make up for the thicker border, so nothing moves when it is tapped. */
export default function Chip({ className, pressed, type = 'button', ...props }: React.ComponentProps<'button'> & { pressed: boolean }) {
  return (
    <button
      aria-pressed={pressed}
      className={cn(
        'type-label min-h-12 max-w-full rounded-full wrap-anywhere transition-colors duration-150 ease-out',
        pressed
          ? 'border-2 border-foreground bg-pink-soft px-3.5 py-1.5'
          : 'border border-input bg-card px-[15px] py-[7px] hover:bg-accent active:bg-accent',
        className,
      )}
      type={type}
      {...props}
    />
  );
}

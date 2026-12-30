import { cn } from '@/lib/utils';

/** The page's column: 480px at most, or as wide as `className` says. */
export default function PageShell({ className, children }: { className?: string; children: React.ReactNode }) {
  return <main className={cn('mx-auto flex min-h-dvh w-full max-w-content flex-col px-4 pt-6 pb-8', className)}>{children}</main>;
}

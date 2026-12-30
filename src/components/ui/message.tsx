import { CircleAlert, TriangleAlert } from 'lucide-react';

import { cn } from '@/lib/utils';

const message = 'type-body flex items-start gap-2 [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0';
const box = 'rounded-lg p-3';

/** What went wrong and how to fix it. Boxed when it belongs to no field. */
export function ErrorMessage({ boxed = false, className, children, ...props }: React.ComponentProps<'p'> & { boxed?: boolean }) {
  return (
    <p className={cn(message, 'text-destructive', boxed && [box, 'border-2 border-destructive bg-card'], className)} role="alert" {...props}>
      <CircleAlert aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Something the person should know, where the problem is. */
export function Warning({ className, children, ...props }: React.ComponentProps<'p'>) {
  return (
    <p className={cn(message, box, 'bg-warning text-warning-foreground', className)} {...props}>
      <TriangleAlert aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

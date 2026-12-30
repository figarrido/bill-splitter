import Button from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';
import { type ErrorCode } from '@/types/index';

interface FieldErrorProps {
  id?: string;
  error?: ErrorCode;
  className?: string;
  t: Dictionary;
  onRetry?: () => void;
}

/** What went wrong with a field, under it, with a way to try again when it was the connection. */
export default function FieldError({ id, error, className, t, onRetry }: FieldErrorProps) {
  if (!error) {
    return null;
  }
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3', className)}>
      <ErrorMessage className="py-1" id={id}>{t.errors[error]}</ErrorMessage>
      {error === 'notSaved' ? <Button variant="link" onClick={onRetry}>{t.editor.retry}</Button> : null}
    </div>
  );
}

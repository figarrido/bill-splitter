import { ErrorMessage } from '@/components/ui/message';
import Switch from '@/components/ui/switch';
import { type Dictionary } from '@/dictionaries/es';

interface SettleRowProps {
  name: string;
  settled: boolean;
  /** The last change was not saved, and is undone. */
  failed: boolean;
  onSettle: (settled: boolean) => void;
  t: Dictionary;
}

/** Only for the organizer: marks the picked participant as settled. */
export default function SettleRow({ name, settled, failed, onSettle, t }: SettleRowProps) {
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-x-4">
        <p className="type-label min-w-0 wrap-anywhere">{name}</p>
        <Switch checked={settled} className="ml-auto" onClick={() => { onSettle(!settled); }}>{settled ? t.view.settled : t.view.settle}</Switch>
      </div>
      {failed ? <ErrorMessage className="py-1">{t.errors.notSaved}</ErrorMessage> : null}
    </div>
  );
}

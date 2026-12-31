import { Check, Plus, TriangleAlert } from 'lucide-react';

import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { type ViewParticipant } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';
import { plural } from '@/utils/text';

interface SharedByProps {
  /** What is shared, for screen readers. */
  label: string;
  ids: string[];
  /** What each of them pays for it. */
  each: number;
  participants: ViewParticipant[];
  /** One too many: nobody can be added to it, and this says so. */
  spare?: string;
  t: Dictionary;
  onToggle: (participantId: string) => void;
}

/** Everyone who may have shared something equally: one tap each. */
export default function SharedBy({ label, ids, each, participants, spare, t, onToggle }: SharedByProps) {
  return (
    <>
      {/* Always this high, so that the first taps don't move the chips under the finger */}
      <p className="type-small mb-2 flex min-h-7 items-center gap-1">
        {spare ?? (ids.length === 0 ? <><TriangleAlert aria-hidden size={20} />{t.items.unassigned}</> : (
          <span>
            {plural(t.locale, ids.length, t.items.between)}: <strong className="type-receipt-strong">{formatCurrency(each, t.locale)}</strong>
            {ids.length > 1 ? ` ${t.items.each}` : null}
          </span>
        ))}
      </p>
      <div aria-label={label} className="flex flex-wrap gap-2" role="group">
        {participants.map(({ participant_id: id, name }) => {
          const has = ids.includes(id);
          const Icon = has ? Check : Plus;
          return (
            <Chip
              key={id}
              aria-disabled={spare !== undefined}
              className="flex items-center gap-2 text-left aria-disabled:border-dashed aria-disabled:bg-muted aria-disabled:text-muted-foreground"
              pressed={has}
              onClick={() => {
                if (spare === undefined) {
                  onToggle(id);
                }
              }}
            >
              <Icon aria-hidden className="shrink-0" size={20} />
              <span className="min-w-0">{name}</span>
            </Chip>
          );
        })}
      </div>
    </>
  );
}

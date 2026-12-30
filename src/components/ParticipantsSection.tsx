'use client';

import { X } from 'lucide-react';
import { useState } from 'react';

import { addParticipant, deleteParticipant } from '@/actions/participant';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import { ErrorMessage } from '@/components/ui/message';
import { fill } from '@/utils/text';

import type { Dictionary } from '@/dictionaries/es';
import type { ErrorCode, Participant } from '@/types/index';

interface ParticipantsSectionProps {
  billId: string;
  participants: Participant[];
  t: Dictionary;
  onAdd: (participant: Participant) => void;
  onRemove: (participantId: string) => void;
}

export default function ParticipantsSection({ billId, participants, t, onAdd, onRemove }: ParticipantsSectionProps) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState<ErrorCode>();
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleAdd() {
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setError('emptyParticipantName');
      return;
    }

    setAdding(true);
    setError(undefined);

    try {
      const result = await addParticipant(billId, trimmedName);
      if (result.ok) {
        onAdd(result.data);
        setNameInput('');
        setError(undefined);
      } else {
        setError(result.error);
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(participantId: string) {
    setRemovingId(participantId);
    setError(undefined);
    try {
      const result = await deleteParticipant(participantId);
      if (result.ok) {
        onRemove(participantId);
      } else {
        setError(result.error);
      }
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section>
      <h2 className="type-heading mb-3">{t.participants.title}</h2>

      {/* Pill list — only shown when participants.length > 0 */}
      {participants.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-3">
          {participants.map((participant) => (
            <span
              key={participant.participant_id}
              className="type-label flex min-h-12 max-w-full items-center rounded-full border border-input bg-card pl-4"
            >
              <span className="min-w-0 py-1 wrap-anywhere">{participant.name}</span>
              <Button
                aria-label={fill(t.participants.remove, { name: participant.name })}
                className="rounded-full"
                disabled={removingId === participant.participant_id}
                variant="icon"
                onClick={() => void handleRemove(participant.participant_id)}
              >
                <X aria-hidden size={20} />
              </Button>
            </span>
          ))}
        </div>
      ) : null}

      {/* Add form */}
      <div className="flex gap-2">
        <Input
          aria-invalid={error !== undefined}
          aria-label={t.participants.namePlaceholder}
          className="flex-1"
          disabled={adding}
          placeholder={t.participants.namePlaceholder}
          type="text"
          value={nameInput}
          onChange={(e) => {
            setNameInput(e.target.value);
            setError(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleAdd();
            }
          }}
        />
        <Button
          loading={adding}
          variant="secondary"
          onClick={() => void handleAdd()}
        >
          {adding ? t.participants.adding : t.participants.add}
        </Button>
      </div>

      {/* Inline error */}
      {error ? <ErrorMessage className="mt-2">{t.errors[error]}</ErrorMessage> : null}
    </section>
  );
}

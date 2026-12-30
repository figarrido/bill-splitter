'use client';

import { X } from 'lucide-react';
import { useState } from 'react';

import { addParticipant, deleteParticipant } from '@/actions/participant';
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
      <h2 className="text-sm font-medium text-zinc-700 mb-3">{t.participants.title}</h2>

      {/* Pill list — only shown when participants.length > 0 */}
      {participants.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-3">
          {participants.map((participant) => (
            <span
              key={participant.participant_id}
              className="flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-700"
            >
              {participant.name}
              <button
                aria-label={fill(t.participants.remove, { name: participant.name })}
                className="ml-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-50"
                disabled={removingId === participant.participant_id}
                type="button"
                onClick={() => void handleRemove(participant.participant_id)}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {/* Add form */}
      <div className="flex gap-2">
        <input
          className="flex-1 rounded border border-zinc-300 px-2 py-1 text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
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
        <button
          className="rounded border border-zinc-300 px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          disabled={adding}
          type="button"
          onClick={() => void handleAdd()}
        >
          {adding ? t.participants.adding : t.participants.add}
        </button>
      </div>

      {/* Inline error */}
      {error ? <p className="mt-1 text-sm text-red-600" role="alert">{t.errors[error]}</p> : null}
    </section>
  );
}

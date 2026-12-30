'use client';

import Link from 'next/link';
import { notFound, useRouter } from 'next/navigation';
import { use, useEffect, useRef, useState } from 'react';


import {
  deleteBill,
  getBillByShareToken,
  updateBillName,
  updateBillTip,
} from '@/actions/bill';
import { getParticipantsByBillId } from '@/actions/participant';
import CopyButton from '@/components/CopyButton';
import ItemList from '@/components/ItemList';
import ParticipantsSection from '@/components/ParticipantsSection';
import { type Bill, type Participant } from '@/types/index';

interface EditBillPageProps {
  params: Promise<{ share_token: string }>;
}

export default function EditBillPage({ params }: EditBillPageProps) {
  const { share_token } = use(params);
  const router = useRouter();

  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);

  // Participants state — owned by this page, passed to ParticipantsSection and ItemList
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [hasUnassignedItems, setHasUnassignedItems] = useState(false);

  // Inline name editing
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [nameError, setNameError] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Tip field
  const [tipValue, setTipValue] = useState(10);
  const [tipError, setTipError] = useState('');

  // Kebab menu
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    async function fetchBill() {
      const result = await getBillByShareToken(share_token);
      if (!result.ok) {
        notFound();
        return;
      }
      setBill(result.data);
      setNameValue(result.data.name);
      setOriginalName(result.data.name);
      setTipValue(result.data.tip_percentage);
      const participantsResult = await getParticipantsByBillId(result.data.bill_id);
      if (participantsResult.ok) {
        setParticipants(participantsResult.data);
      }
      setLoading(false);
    }
    void fetchBill();
  }, [share_token]);

  // Focus name input when entering edit mode
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  function startEditingName() {
    setNameError('');
    setIsEditingName(true);
  }

  async function saveName() {
    if (!bill) {return;}
    if (!nameValue.trim()) {
      setNameError('Bill name cannot be empty');
      return;
    }
    const result = await updateBillName(bill.bill_id, nameValue.trim());
    if (result.ok) {
      setBill(result.data);
      setNameValue(result.data.name);
      setOriginalName(result.data.name);
      setIsEditingName(false);
      setNameError('');
    } else {
      setNameError(result.error);
    }
  }

  function cancelEditingName() {
    setNameValue(originalName);
    setIsEditingName(false);
    setNameError('');
  }

  function handleNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      void saveName();
    } else if (e.key === 'Escape') {
      cancelEditingName();
    }
  }

  async function saveTip() {
    if (!bill) {return;}
    const parsed = Math.round(tipValue);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
      setTipError('Tip must be 0–100');
      return;
    }
    const result = await updateBillTip(bill.bill_id, parsed);
    if (result.ok) {
      setBill(result.data);
      setTipValue(result.data.tip_percentage);
      setTipError('');
    } else {
      setTipError(result.error);
    }
  }

  function handleTipChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = parseInt(e.target.value, 10);
    setTipValue(isNaN(val) ? 0 : val);
    setTipError('');
  }

  function handleMenuToggle() {
    setMenuOpen((prev) => !prev);
    setConfirmingDelete(false);
    setDeleteError('');
  }

  function handleDeleteClick() {
    setConfirmingDelete(true);
    setDeleteError('');
  }

  function handleCancelDelete() {
    setConfirmingDelete(false);
    setMenuOpen(false);
    setDeleteError('');
  }

  async function handleConfirmDelete() {
    if (!bill) {return;}
    setDeleteLoading(true);
    const result = await deleteBill(bill.bill_id);
    if (result.ok) {
      router.push('/');
    } else {
      setDeleteError(result.error);
      setDeleteLoading(false);
    }
  }

  function handleParticipantAdd(participant: Participant) {
    setParticipants((prev) => [...prev, participant]);
  }

  function handleParticipantRemove(participantId: string) {
    setParticipants((prev) => prev.filter((p) => p.participant_id !== participantId));
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

  if (!bill) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="relative mx-auto max-w-2xl px-4 py-8 pb-24">
        {/* Header: bill name + kebab menu */}
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-4">
            {isEditingName ? (
              <div>
                <input
                  ref={nameInputRef}
                  className="w-full rounded border border-zinc-300 bg-white px-2 py-1 text-2xl font-semibold text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  type="text"
                  value={nameValue}
                  onBlur={() => void saveName()}
                  onChange={(e) => { setNameValue(e.target.value); }}
                  onKeyDown={handleNameKeyDown}
                />
                {nameError ? <p className="mt-1 text-sm text-red-600">{nameError}</p> : null}
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-semibold text-zinc-900">
                  <button
                    className="block w-full cursor-pointer text-left hover:text-zinc-700"
                    title="Click to edit"
                    type="button"
                    onClick={startEditingName}
                  >
                    {bill.name}
                  </button>
                </h1>
                {nameError ? <p className="mt-1 text-sm text-red-600">{nameError}</p> : null}
              </div>
            )}

            {/* View Summary link + CopyButton */}
            <div className="mt-2 flex items-center gap-2">
              <Link
                className="text-sm text-zinc-500 hover:text-zinc-700"
                href="/"
              >
                Home
              </Link>
              <Link
                className="text-sm text-zinc-500 hover:text-zinc-700"
                href={`/bills/${share_token}`}
              >
                View Summary
              </Link>
              {hasUnassignedItems ? (
                <span className="text-xs text-orange-600">Some items unassigned</span>
              ) : null}
              <CopyButton shareToken={share_token} />
            </div>

            {/* Tip field */}
            <div className="mt-2 flex items-center gap-2 text-sm text-zinc-600">
              <label className="shrink-0" htmlFor="tip-input">
                Tip:
              </label>
              <input
                className="w-16 rounded border border-zinc-300 px-2 py-1 text-center text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                id="tip-input"
                max={100}
                min={0}
                step={1}
                type="number"
                value={tipValue}
                onBlur={() => void saveTip()}
                onChange={handleTipChange}
              />
              <span className="text-zinc-500">%</span>
              {tipError ? <span className="text-sm text-red-600">{tipError}</span> : null}
            </div>
          </div>

          {/* Kebab menu */}
          <div className="relative">
            <button
              aria-label="Bill options"
              className="rounded p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
              type="button"
              onClick={handleMenuToggle}
            >
              ⋮
            </button>

            {menuOpen ? <div className="absolute right-0 top-8 z-10 w-44 rounded-md border border-zinc-200 bg-white shadow-md">
                {!confirmingDelete ? (
                  <button
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-zinc-50"
                    type="button"
                    onClick={handleDeleteClick}
                  >
                    Delete bill
                  </button>
                ) : (
                  <div className="p-3">
                    <p className="mb-2 text-xs text-zinc-700">
                      Delete this bill permanently?
                    </p>
                    {deleteError ? <p className="mb-2 text-xs text-red-600">{deleteError}</p> : null}
                    <div className="flex gap-2">
                      <button
                        className="flex-1 rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                        disabled={deleteLoading}
                        type="button"
                        onClick={handleCancelDelete}
                      >
                        Cancel
                      </button>
                      <button
                        className="flex-1 rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50"
                        disabled={deleteLoading}
                        type="button"
                        onClick={() => void handleConfirmDelete()}
                      >
                        {deleteLoading ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </div>
                )}
              </div> : null}
          </div>
        </div>

        {/* Items section */}
        <div className="mt-8">
          <ItemList
            billId={bill.bill_id}
            participants={participants}
            tipPercentage={tipValue}
            onUnassignedChange={(count) => { setHasUnassignedItems(count > 0); }}
          />
        </div>

        {/* Participants section */}
        <div className="mt-8">
          <ParticipantsSection
            billId={bill.bill_id}
            participants={participants}
            onAdd={handleParticipantAdd}
            onRemove={handleParticipantRemove}
          />
        </div>

        {/* Unassigned warning banner — loading guard above ensures this never flashes on page load */}
        {hasUnassignedItems ? (
          <div className="mt-4 rounded-md border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
            Some items have no assignees — assign everyone before sharing.
          </div>
        ) : null}
      </div>
    </div>
  );
}

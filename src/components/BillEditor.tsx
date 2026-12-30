'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { deleteBill, updateBillName, updateBillTip } from '@/actions/bill';
import CopyButton from '@/components/CopyButton';
import ItemList from '@/components/ItemList';
import ParticipantsSection from '@/components/ParticipantsSection';
import { type Dictionary } from '@/dictionaries/es';
import { type Bill, type ErrorCode, type Participant } from '@/types/index';

interface BillEditorProps {
  initialBill: Bill;
  initialParticipants: Participant[];
  t: Dictionary;
}

export default function BillEditor({ initialBill, initialParticipants, t }: BillEditorProps) {
  const router = useRouter();

  const [bill, setBill] = useState(initialBill);

  // Participants state — owned here, passed to ParticipantsSection and ItemList
  const [participants, setParticipants] = useState(initialParticipants);
  const [hasUnassignedItems, setHasUnassignedItems] = useState(false);

  // Inline name editing
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameValue, setNameValue] = useState(initialBill.name);
  const [originalName, setOriginalName] = useState(initialBill.name);
  const [nameError, setNameError] = useState<ErrorCode>();
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Tip field
  const [tipValue, setTipValue] = useState(initialBill.tip_percentage);
  const [tipError, setTipError] = useState<ErrorCode>();

  // Kebab menu
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<ErrorCode>();
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Focus name input when entering edit mode
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  function startEditingName() {
    setNameError(undefined);
    setIsEditingName(true);
  }

  async function saveName() {
    if (!nameValue.trim()) {
      setNameError('emptyBillName');
      return;
    }
    const result = await updateBillName(bill.bill_id, nameValue.trim());
    if (result.ok) {
      setBill(result.data);
      setNameValue(result.data.name);
      setOriginalName(result.data.name);
      setIsEditingName(false);
      setNameError(undefined);
    } else {
      setNameError(result.error);
    }
  }

  function cancelEditingName() {
    setNameValue(originalName);
    setIsEditingName(false);
    setNameError(undefined);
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
    const parsed = Math.round(tipValue);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
      setTipError('invalidTip');
      return;
    }
    const result = await updateBillTip(bill.bill_id, parsed);
    if (result.ok) {
      setBill(result.data);
      setTipValue(result.data.tip_percentage);
      setTipError(undefined);
    } else {
      setTipError(result.error);
    }
  }

  function handleTipChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = parseInt(e.target.value, 10);
    setTipValue(isNaN(val) ? 0 : val);
    setTipError(undefined);
  }

  function handleMenuToggle() {
    setMenuOpen((prev) => !prev);
    setConfirmingDelete(false);
    setDeleteError(undefined);
  }

  function handleDeleteClick() {
    setConfirmingDelete(true);
    setDeleteError(undefined);
  }

  function handleCancelDelete() {
    setConfirmingDelete(false);
    setMenuOpen(false);
    setDeleteError(undefined);
  }

  async function handleConfirmDelete() {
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
                {nameError ? <p className="mt-1 text-sm text-red-600" role="alert">{t.errors[nameError]}</p> : null}
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-semibold text-zinc-900">
                  <button
                    className="block w-full cursor-pointer text-left hover:text-zinc-700"
                    title={t.editor.rename}
                    type="button"
                    onClick={startEditingName}
                  >
                    {bill.name}
                  </button>
                </h1>
                {nameError ? <p className="mt-1 text-sm text-red-600" role="alert">{t.errors[nameError]}</p> : null}
              </div>
            )}

            {/* View link + CopyButton */}
            <div className="mt-2 flex items-center gap-2">
              <Link
                className="text-sm text-zinc-500 hover:text-zinc-700"
                href="/"
              >
                {t.editor.home}
              </Link>
              <Link
                className="text-sm text-zinc-500 hover:text-zinc-700"
                href={`/b/${bill.code}`}
              >
                {t.editor.summary}
              </Link>
              {hasUnassignedItems ? (
                <span className="text-xs text-orange-600">{t.editor.unassigned}</span>
              ) : null}
              <CopyButton code={bill.code} t={t.copyLink} />
            </div>

            {/* Tip field */}
            <div className="mt-2 flex items-center gap-2 text-sm text-zinc-600">
              <label className="shrink-0" htmlFor="tip-input">
                {t.editor.tip}:
              </label>
              <input
                className="w-16 rounded border border-zinc-300 px-2 py-1 text-center text-base text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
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
              {tipError ? <span className="text-sm text-red-600" role="alert">{t.errors[tipError]}</span> : null}
            </div>
          </div>

          {/* Kebab menu */}
          <div className="relative">
            <button
              aria-label={t.editor.options}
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
                    {t.editor.delete}
                  </button>
                ) : (
                  <div className="p-3">
                    <p className="mb-2 text-xs text-zinc-700">
                      {t.editor.confirmDelete}
                    </p>
                    {deleteError ? <p className="mb-2 text-xs text-red-600" role="alert">{t.errors[deleteError]}</p> : null}
                    <div className="flex gap-2">
                      <button
                        className="flex-1 rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                        disabled={deleteLoading}
                        type="button"
                        onClick={handleCancelDelete}
                      >
                        {t.editor.cancel}
                      </button>
                      <button
                        className="flex-1 rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50"
                        disabled={deleteLoading}
                        type="button"
                        onClick={() => void handleConfirmDelete()}
                      >
                        {deleteLoading ? t.editor.deleting : t.editor.confirm}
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
            t={t}
            tipPercentage={tipValue}
            onUnassignedChange={setHasUnassignedItems}
          />
        </div>

        {/* Participants section */}
        <div className="mt-8">
          <ParticipantsSection
            billId={bill.bill_id}
            participants={participants}
            t={t}
            onAdd={handleParticipantAdd}
            onRemove={handleParticipantRemove}
          />
        </div>

        {/* Unassigned warning banner */}
        {hasUnassignedItems ? (
          <div className="mt-4 rounded-md border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
            {t.editor.assignFirst}
          </div>
        ) : null}
      </div>
    </div>
  );
}

'use client';

import { EllipsisVertical, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { deleteBill, updateBillName, updateBillTip } from '@/actions/bill';
import CopyButton from '@/components/CopyButton';
import ItemList from '@/components/ItemList';
import PageShell from '@/components/PageShell';
import ParticipantsSection from '@/components/ParticipantsSection';
import Button, { buttonVariants } from '@/components/ui/button';
import Input from '@/components/ui/input';
import { ErrorMessage, Warning } from '@/components/ui/message';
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
    <PageShell className="max-w-edit pb-32">
      {/* Header: bill name + kebab menu */}
      <div className="flex items-start justify-between">
        <div className="flex-1 pr-4">
          {isEditingName ? (
            <div>
              <Input
                ref={nameInputRef}
                aria-invalid={nameError !== undefined}
                aria-label={t.createBill.name}
                type="text"
                value={nameValue}
                onBlur={() => void saveName()}
                onChange={(e) => { setNameValue(e.target.value); }}
                onKeyDown={handleNameKeyDown}
              />
              {nameError ? <ErrorMessage className="mt-2">{t.errors[nameError]}</ErrorMessage> : null}
            </div>
          ) : (
            <div>
              <h1 className="type-title">
                <button
                  className="block min-h-11 w-full cursor-pointer rounded-lg text-left wrap-anywhere decoration-pink-line decoration-2 underline-offset-4 hover:underline"
                  title={t.editor.rename}
                  type="button"
                  onClick={startEditingName}
                >
                  {bill.name}
                </button>
              </h1>
              {nameError ? <ErrorMessage className="mt-2">{t.errors[nameError]}</ErrorMessage> : null}
            </div>
          )}

          {/* View link + CopyButton */}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              className={buttonVariants({ variant: 'link' })}
              href="/"
            >
              {t.editor.home}
            </Link>
            <Link
              className={buttonVariants({ variant: 'link' })}
              href={`/b/${bill.code}`}
            >
              {t.editor.summary}
            </Link>
            {hasUnassignedItems ? (
              <span className="type-small flex items-center gap-2">
                <TriangleAlert aria-hidden size={20} />
                {t.editor.unassigned}
              </span>
            ) : null}
            <CopyButton code={bill.code} t={t.copyLink} />
          </div>

          {/* Tip field */}
          <div className="mt-2 flex items-center gap-2">
            <label className="type-label shrink-0" htmlFor="tip-input">
              {t.editor.tip}:
            </label>
            <Input
              aria-invalid={tipError !== undefined}
              className="w-20 text-center"
              id="tip-input"
              max={100}
              min={0}
              step={1}
              type="number"
              value={tipValue}
              onBlur={() => void saveTip()}
              onChange={handleTipChange}
            />
            <span>%</span>
          </div>
          {tipError ? <ErrorMessage className="mt-2">{t.errors[tipError]}</ErrorMessage> : null}
        </div>

        {/* Kebab menu */}
        <div className="relative">
          <Button aria-label={t.editor.options} variant="icon" onClick={handleMenuToggle}>
            <EllipsisVertical aria-hidden size={20} />
          </Button>

          {menuOpen ? <div className="absolute right-0 top-12 z-10 w-72 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-float">
              {!confirmingDelete ? (
                <button
                  className="type-label min-h-12 w-full rounded-lg px-3 text-left text-destructive transition-colors duration-150 ease-out hover:bg-accent active:bg-accent"
                  type="button"
                  onClick={handleDeleteClick}
                >
                  {t.editor.delete}
                </button>
              ) : (
                <div className="p-2">
                  <p className="type-label mb-3">
                    {t.editor.confirmDelete}
                  </p>
                  {deleteError ? <ErrorMessage className="mb-3">{t.errors[deleteError]}</ErrorMessage> : null}
                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      disabled={deleteLoading}
                      variant="secondary"
                      onClick={handleCancelDelete}
                    >
                      {t.editor.cancel}
                    </Button>
                    <Button
                      className="flex-1"
                      loading={deleteLoading}
                      variant="destructive"
                      onClick={() => void handleConfirmDelete()}
                    >
                      {deleteLoading ? t.editor.deleting : t.editor.confirm}
                    </Button>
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
        <Warning className="mt-4">{t.editor.assignFirst}</Warning>
      ) : null}
    </PageShell>
  );
}

'use server';

import { failed } from '@/lib/failed';
import { sessionClient } from '@/lib/supabase';
import { PAYMENT_FIELDS, readPaymentField } from '@/utils/payment';
import { splitOf, unitsOf } from '@/utils/split';

import type { ActionResult, Assignment, ItemWithAssignees, Participant, PaymentDetails, Split } from '@/types/index';

/**
 * Fetches all participants for a bill, ordered by creation time (oldest first).
 */
export async function getParticipantsByBillId(billId: string): Promise<ActionResult<Participant[]>> {
  try {
    const supabase = await sessionClient();
    const result = await supabase
      .from('participants')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (result.error) {
      return failed(result.error);
    }
    return { ok: true, data: result.data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Adds a new participant to a bill, under the id the screen already uses for them.
 * Safe to repeat when the answer to the first try was lost.
 * name is trimmed before insert; empty name is rejected.
 * Duplicate names within the same bill (unique_violation 23505) have their own error.
 */
export async function addParticipant(billId: string, name: string, participantId: string): Promise<ActionResult<Participant>> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'emptyParticipantName' };
  }
  try {
    const supabase = await sessionClient();
    const result = await supabase
      .from('participants')
      .upsert({ participant_id: participantId, bill_id: billId, name: trimmedName })
      .select()
      .single();
    if (result.error) {
      if (result.error.code === '23505') {
        return { ok: false, error: 'participantExists' };
      }
      return failed(result.error);
    }
    return { ok: true, data: result.data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Updates how to pay a participant back: only the fields given, null or empty for none. Each one is checked,
 * and stored in one form however it was typed.
 */
export async function updatePaymentDetails(participantId: string, details: PaymentDetails): Promise<ActionResult<null>> {
  const patch: PaymentDetails = {};
  // Only these: the call comes from a browser and could carry any other column
  for (const field of PAYMENT_FIELDS.filter((name) => details[name] !== undefined)) {
    const result = readPaymentField(field, details[field]);
    if (result.error) {
      return { ok: false, error: result.error };
    }
    patch[field] = result.value;
  }
  try {
    const supabase = await sessionClient();
    const result = await supabase
      .from('participants')
      .update(patch)
      .eq('participant_id', participantId)
      .select('participant_id')
      .single();
    if (result.error) {
      return failed(result.error);
    }
    return { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Marks a participant as settled with the amount they paid back, or as not settled with null.
 */
export async function setSettled(participantId: string, amount: number | null): Promise<ActionResult<null>> {
  if (amount !== null && (!Number.isInteger(amount) || amount < 0)) {
    return { ok: false, error: 'unexpected' };
  }
  try {
    const supabase = await sessionClient();
    const { error } = await supabase
      .from('participants')
      .update({ settled_amount: amount })
      .eq('participant_id', participantId)
      // An error when it changes nothing: the policies hide a participant from everyone but the organizer
      .select('participant_id')
      .single();
    return error ? failed(error) : { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Deletes a participant by participantId.
 * DB ON DELETE CASCADE on item_participants.participant_id clears their assignment rows automatically.
 */
export async function deleteParticipant(participantId: string): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    const result = await supabase
      .from('participants')
      .delete()
      .eq('participant_id', participantId)
      .select('participant_id')
      .single();
    if (result.error) {
      return failed(result.error);
    }
    return { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Replaces who had an item and how it is split, in one database function: a failure leaves what was there.
 */
export async function setAssignees(itemId: string, { assignee_ids, units, split = 'equal', portions = {} }: Assignment): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    const had = { item: itemId, participant_ids: assignee_ids, units: assignee_ids.map((id) => unitsOf({ units }, id)) };
    let saved = await supabase.rpc('set_item_participants', { ...had, split, portions });
    // PGRST202 = no such function: for the minute a deploy takes, the database can be behind the app. The one before
    // takes only what units can say; anything else is not saved, so that it can be tried again.
    if (saved.error?.code === 'PGRST202' && split === splitOf({ assignee_ids, units })) {
      saved = await supabase.rpc('set_item_participants', had);
    }
    return saved.error ? failed(saved.error) : { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Fetches all items for a bill enriched with their assignee participant IDs.
 * Items are ordered by creation time (oldest first).
 * Uses two queries (items then item_participants) joined in memory via a Map for efficiency.
 */
export async function getItemsWithAssigneesByBillId(
  billId: string,
): Promise<ActionResult<ItemWithAssignees[]>> {
  try {
    const supabase = await sessionClient();
    const itemsResult = await supabase
      .from('items')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (itemsResult.error) {
      return failed(itemsResult.error);
    }

    const items = itemsResult.data;
    if (items.length === 0) {
      return { ok: true, data: [] };
    }

    const assignmentsResult = await supabase
      .from('item_participants')
      .select()
      .in(
        'item_id',
        items.map((i) => i.item_id),
      );
    if (assignmentsResult.error) {
      return failed(assignmentsResult.error);
    }

    const assignments = assignmentsResult.data;
    const none = (): Required<Omit<Assignment, 'split'>> => ({ assignee_ids: [], units: {}, portions: {} });
    const assigneeMap = new Map<string, ReturnType<typeof none>>();
    for (const row of assignments) {
      const had = assigneeMap.get(row.item_id) ?? none();
      assigneeMap.set(row.item_id, had);
      had.assignee_ids.push(row.participant_id);
      if (row.units !== 1) {
        had.units[row.participant_id] = row.units;
      }
      if (row.portions) {
        had.portions[row.participant_id] = row.portions;
      }
    }

    return {
      ok: true,
      data: items.map((item) => ({
        ...item,
        // The database takes no other
        split: item.split as Split,
        ...(assigneeMap.get(item.item_id) ?? none()),
      })),
    };
  } catch (err) {
    return failed(err);
  }
}

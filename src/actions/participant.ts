'use server';

import { failed } from '@/lib/failed';
import { sessionClient } from '@/lib/supabase';
import { unitsOf } from '@/utils/calculations';
import { PAYMENT_FIELDS, readPaymentField } from '@/utils/payment';

import type { ActionResult, ItemWithAssignees, Participant, PaymentDetails, Units } from '@/types/index';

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
 * Replaces who had an item, and their units, in one database function: a failure leaves the previous ones.
 */
export async function setAssignees(
  itemId: string,
  participantIds: string[],
  units: Units,
): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    const saved = await supabase.rpc('set_item_participants', {
      item: itemId,
      participant_ids: participantIds,
      units: participantIds.map((id) => unitsOf({ units }, id)),
    });
    if (!saved.error) {
      return { ok: true, data: null };
    }
    // PGRST202 = no such function: for the minute a deploy takes, the database can be behind the app
    if (saved.error.code !== 'PGRST202' || Object.keys(units).length > 0) {
      return failed(saved.error);
    }
    const deleteResult = await supabase.from('item_participants').delete().eq('item_id', itemId);
    if (deleteResult.error) {
      return failed(deleteResult.error);
    }

    if (participantIds.length > 0) {
      const insertResult = await supabase
        .from('item_participants')
        .insert(participantIds.map((pid) => ({ item_id: itemId, participant_id: pid })));
      if (insertResult.error) {
        return failed(insertResult.error);
      }
    }

    return { ok: true, data: null };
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
    const assigneeMap = new Map<string, { assignee_ids: string[]; units: Units }>();
    for (const row of assignments) {
      const had = assigneeMap.get(row.item_id) ?? { assignee_ids: [], units: {} };
      assigneeMap.set(row.item_id, had);
      had.assignee_ids.push(row.participant_id);
      if (row.units !== 1) {
        had.units[row.participant_id] = row.units;
      }
    }

    return {
      ok: true,
      data: items.map((item) => ({
        ...item,
        ...(assigneeMap.get(item.item_id) ?? { assignee_ids: [], units: {} }),
      })),
    };
  } catch (err) {
    return failed(err);
  }
}

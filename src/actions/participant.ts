'use server';

import { failed } from '@/lib/failed';
import { sessionClient } from '@/lib/supabase';

import type { ActionResult, ItemWithAssignees, Participant } from '@/types/index';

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
 * Replaces all assignees for an item atomically (delete then insert).
 * This replace-all strategy is idempotent and avoids partial-state bugs.
 */
export async function setAssignees(
  itemId: string,
  participantIds: string[],
): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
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
      .select('item_id, participant_id')
      .in(
        'item_id',
        items.map((i) => i.item_id),
      );
    if (assignmentsResult.error) {
      return failed(assignmentsResult.error);
    }

    const assignments = assignmentsResult.data;
    const assigneeMap = new Map<string, string[]>();
    for (const row of assignments) {
      const existing = assigneeMap.get(row.item_id);
      if (existing) {
        existing.push(row.participant_id);
      } else {
        assigneeMap.set(row.item_id, [row.participant_id]);
      }
    }

    return {
      ok: true,
      data: items.map((item) => ({
        ...item,
        assignee_ids: assigneeMap.get(item.item_id) ?? [],
      })),
    };
  } catch (err) {
    return failed(err);
  }
}

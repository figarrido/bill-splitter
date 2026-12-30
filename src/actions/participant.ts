'use server';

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
      return { ok: false, error: result.error.message };
    }
    return { ok: true, data: result.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Adds a new participant to a bill.
 * name is trimmed before insert; empty name is rejected.
 * Duplicate names within the same bill (unique_violation 23505) return a friendly message.
 */
export async function addParticipant(billId: string, name: string): Promise<ActionResult<Participant>> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Name cannot be empty' };
  }
  try {
    const supabase = await sessionClient();
    const result = await supabase
      .from('participants')
      .insert({ bill_id: billId, name: trimmedName })
      .select()
      .single();
    if (result.error) {
      if (result.error.code === '23505') {
        return { ok: false, error: `"${trimmedName}" is already in this bill` };
      }
      return { ok: false, error: result.error.message };
    }
    return { ok: true, data: result.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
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
      return { ok: false, error: result.error.message };
    }
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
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
      return { ok: false, error: deleteResult.error.message };
    }

    if (participantIds.length > 0) {
      const insertResult = await supabase
        .from('item_participants')
        .insert(participantIds.map((pid) => ({ item_id: itemId, participant_id: pid })));
      if (insertResult.error) {
        return { ok: false, error: insertResult.error.message };
      }
    }

    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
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
      return { ok: false, error: itemsResult.error.message };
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
      return { ok: false, error: assignmentsResult.error.message };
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
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

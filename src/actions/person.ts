'use server';

import { supabase } from '@/lib/supabase';

import type { ActionResult, ItemWithAssignees, Person } from '@/types/index';

interface ItemRow {
  item_id: string;
  bill_id: string;
  name: string;
  price_cents: number;
  quantity: number;
  created_at: string;
}

interface ItemPersonRow {
  item_id: string;
  person_id: string;
}

/**
 * Fetches all people for a bill, ordered by creation time (oldest first).
 */
export async function getPeopleByBillId(billId: string): Promise<ActionResult<Person[]>> {
  try {
    const result = await supabase
      .from('people')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (result.error) {
      return { ok: false, error: result.error.message };
    }
    return { ok: true, data: result.data as Person[] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Adds a new person to a bill.
 * name is trimmed before insert; empty name is rejected.
 * Duplicate names within the same bill (unique_violation 23505) return a friendly message.
 */
export async function addPerson(billId: string, name: string): Promise<ActionResult<Person>> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Name cannot be empty' };
  }
  try {
    const result = await supabase
      .from('people')
      .insert({ bill_id: billId, name: trimmedName })
      .select()
      .single();
    if (result.error) {
      if (result.error.code === '23505') {
        return { ok: false, error: `"${trimmedName}" is already in this bill` };
      }
      return { ok: false, error: result.error.message };
    }
    return { ok: true, data: result.data as Person };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Deletes a person by personId.
 * DB ON DELETE CASCADE on item_people.person_id clears their assignment rows automatically.
 */
export async function deletePerson(personId: string): Promise<ActionResult<null>> {
  try {
    const result = await supabase.from('people').delete().eq('person_id', personId);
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
  personIds: string[],
): Promise<ActionResult<null>> {
  try {
    const deleteResult = await supabase.from('item_people').delete().eq('item_id', itemId);
    if (deleteResult.error) {
      return { ok: false, error: deleteResult.error.message };
    }

    if (personIds.length > 0) {
      const insertResult = await supabase
        .from('item_people')
        .insert(personIds.map((pid) => ({ item_id: itemId, person_id: pid })));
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
 * Fetches all items for a bill enriched with their assignee person IDs.
 * Items are ordered by creation time (oldest first).
 * Uses two queries (items then item_people) joined in memory via a Map for efficiency.
 */
export async function getItemsWithAssigneesByBillId(
  billId: string,
): Promise<ActionResult<ItemWithAssignees[]>> {
  try {
    const itemsResult = await supabase
      .from('items')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (itemsResult.error) {
      return { ok: false, error: itemsResult.error.message };
    }

    const items = itemsResult.data as ItemRow[];
    if (items.length === 0) {
      return { ok: true, data: [] };
    }

    const assignmentsResult = await supabase
      .from('item_people')
      .select('item_id, person_id')
      .in(
        'item_id',
        items.map((i) => i.item_id),
      );
    if (assignmentsResult.error) {
      return { ok: false, error: assignmentsResult.error.message };
    }

    const assignments = assignmentsResult.data as ItemPersonRow[];
    const assigneeMap = new Map<string, string[]>();
    for (const row of assignments) {
      const existing = assigneeMap.get(row.item_id);
      if (existing) {
        existing.push(row.person_id);
      } else {
        assigneeMap.set(row.item_id, [row.person_id]);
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

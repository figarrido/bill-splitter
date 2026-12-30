'use server';

import { sessionClient } from '@/lib/supabase';

import type { ActionResult, Item } from '@/types/index';

/**
 * Fetches all items for a bill, ordered by creation time (oldest first).
 */
export async function getItemsByBillId(billId: string): Promise<ActionResult<Item[]>> {
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('items')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (error) {return { ok: false, error: error.message };}
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Adds a new item to a bill with the given name and price.
 * quantity defaults to 1 via the DB default.
 * name is trimmed before insert; empty name is rejected.
 */
export async function addItem(
  billId: string,
  name: string,
  price: number,
): Promise<ActionResult<Item>> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Item name cannot be empty' };
  }
  if (!Number.isInteger(price) || price < 0) {
    return { ok: false, error: 'Price must be a non-negative integer' };
  }
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('items')
      .insert({ bill_id: billId, name: trimmedName, price })
      .select()
      .single();
    if (error) {return { ok: false, error: error.message };}
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Updates one or more fields on an existing item.
 * Only the fields present in the patch object are updated.
 * name, if provided, is trimmed and must not be empty.
 * price, if provided, must be a non-negative integer.
 * quantity, if provided, must be a positive integer (>= 1).
 */
export async function updateItem(
  itemId: string,
  patch: { name?: string; price?: number; quantity?: number },
): Promise<ActionResult<Item>> {
  const sanitized: { name?: string; price?: number; quantity?: number } = {};
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (!trimmed) {return { ok: false, error: 'Item name cannot be empty' };}
    sanitized.name = trimmed;
  }
  if (patch.price !== undefined) {
    if (!Number.isInteger(patch.price) || patch.price < 0) {
      return { ok: false, error: 'Price must be a non-negative integer' };
    }
    sanitized.price = patch.price;
  }
  if (patch.quantity !== undefined) {
    if (!Number.isInteger(patch.quantity) || patch.quantity < 1) {
      return { ok: false, error: 'Quantity must be a positive integer' };
    }
    sanitized.quantity = patch.quantity;
  }
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('items')
      .update(sanitized)
      .eq('item_id', itemId)
      .select()
      .single();
    if (error) {return { ok: false, error: error.message };}
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

/**
 * Deletes an item by itemId.
 * DB cascade removes associated item_participants rows automatically.
 */
export async function deleteItem(itemId: string): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    const { error } = await supabase.from('items').delete().eq('item_id', itemId).select('item_id').single();
    if (error) {return { ok: false, error: error.message };}
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

'use server';

import { failed } from '@/lib/failed';
import { sessionClient } from '@/lib/supabase';

import type { ActionResult, Discount, Item } from '@/types/index';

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
    if (error) {return failed(error);}
    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Adds a new item to a bill with the given name and price, under the id the screen already uses for it.
 * Safe to repeat when the answer to the first try was lost.
 * quantity defaults to 1 via the DB default.
 * name is trimmed before insert; empty name is rejected.
 */
export async function addItem(
  billId: string,
  name: string,
  price: number,
  itemId: string,
): Promise<ActionResult<Item>> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'emptyItemName' };
  }
  if (!Number.isInteger(price) || price < 0) {
    return { ok: false, error: 'invalidPrice' };
  }
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('items')
      .upsert({ item_id: itemId, bill_id: billId, name: trimmedName, price })
      .select()
      .single();
    if (error) {return failed(error);}
    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Updates one or more fields on an existing item.
 * Only the fields present in the patch object are updated.
 * name, if provided, is trimmed and must not be empty.
 * price, if provided, must be a non-negative integer.
 * quantity, if provided, must be a positive integer (>= 1).
 * discount_percentage (0 to 100) and discount_amount (0 or more) are integers, or null for none; only one may have a value.
 */
export async function updateItem(
  itemId: string,
  patch: { name?: string; price?: number; quantity?: number } & Discount,
): Promise<ActionResult<Item>> {
  const sanitized: typeof patch = {};
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (!trimmed) {return { ok: false, error: 'emptyItemName' };}
    sanitized.name = trimmed;
  }
  if (patch.price !== undefined) {
    if (!Number.isInteger(patch.price) || patch.price < 0) {
      return { ok: false, error: 'invalidPrice' };
    }
    sanitized.price = patch.price;
  }
  if (patch.quantity !== undefined) {
    if (!Number.isInteger(patch.quantity) || patch.quantity < 1) {
      return { ok: false, error: 'invalidQuantity' };
    }
    sanitized.quantity = patch.quantity;
  }
  for (const [field, max] of [['discount_percentage', 100], ['discount_amount', Infinity]] as const) {
    const value = patch[field];
    if (value !== undefined) {
      if (value !== null && (!Number.isInteger(value) || value < 0 || value > max)) {
        return { ok: false, error: 'invalidDiscount' };
      }
      sanitized[field] = value;
    }
  }
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('items')
      .update(sanitized)
      .eq('item_id', itemId)
      .select()
      .single();
    if (error) {return failed(error);}
    return { ok: true, data };
  } catch (err) {
    return failed(err);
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
    if (error) {return failed(error);}
    return { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

'use server';

import { failed } from '@/lib/failed';
import { sessionClient, userId } from '@/lib/supabase';
import { isValidDiscount } from '@/utils/calculations';

import type { ActionResult, Bill, BillDiscount, BillView } from '@/types/index';

/**
 * Creates a new bill with the given name, organized by the signed-in user.
 * organizer_id, code, share_token and tip_percentage use DB defaults.
 */
export async function createBill(name: string): Promise<ActionResult<Bill>> {
  try {
    const supabase = await sessionClient();
    // Without an organizer nobody could change the bill later
    if (!(await userId(supabase))) {
      return { ok: false, error: 'noSession' };
    }
    const { data, error } = await supabase
      .from('bills')
      .insert({ name })
      .select()
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Lists the bills the signed-in user organizes, newest first; none without a session.
 */
export async function getMyBills(): Promise<ActionResult<Bill[]>> {
  try {
    const supabase = await sessionClient();
    const organizerId = await userId(supabase);
    if (!organizerId) {
      return { ok: true, data: [] };
    }
    const { data, error } = await supabase
      .from('bills')
      .select()
      .eq('organizer_id', organizerId)
      .order('created_at', { ascending: false });
    if (error) {
      return failed(error);
    }
    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Reads a bill for its view link: anyone with the code, with no session.
 * Returns an error if no bill matches the code.
 */
export async function viewBill(code: string): Promise<ActionResult<BillView>> {
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase.rpc('view_bill_by_code', { bill_code: code });
    if (error) {
      return failed(error);
    }
    if (data === null) {
      return { ok: false, error: 'billNotFound' };
    }
    // The function in supabase/schemas/04_functions.sql builds exactly this
    return { ok: true, data: data as unknown as BillView };
  } catch (err) {
    return failed(err);
  }
}

/**
 * The code of the bill an address sent before the short ones leads to, for anyone who has it.
 */
export async function getBillCode(shareToken: string): Promise<ActionResult<string>> {
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase.rpc('view_bill', { token: shareToken });
    if (error) {
      // 22P02 = not a uuid
      if (error.code === '22P02') {
        return { ok: false, error: 'billNotFound' };
      }
      return failed(error);
    }
    // Also when the database is still behind the app: browsers keep a permanent redirect, so never a wrong one
    const code = (data as { code?: string } | null)?.code;
    return code ? { ok: true, data: code } : { ok: false, error: 'billNotFound' };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Fetches a bill by its code, for its organizer: to anyone else it doesn't exist.
 */
export async function getBillByCode(code: string): Promise<ActionResult<Bill>> {
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('bills')
      .select()
      .eq('code', code)
      .single();

    if (error) {
      // PGRST116 = "The result contains 0 rows" (not found)
      if (error.code === 'PGRST116') {
        return { ok: false, error: 'billNotFound' };
      }
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Updates the name of a bill identified by billId.
 * Validates that name is non-empty before hitting Supabase.
 */
export async function updateBillName(billId: string, name: string): Promise<ActionResult<Bill>> {
  if (!name.trim()) {
    return { ok: false, error: 'emptyBillName' };
  }

  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('bills')
      .update({ name })
      .eq('bill_id', billId)
      .select()
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Updates the tip percentage of a bill identified by billId.
 * Validates that tipPercentage is a non-negative integer between 0 and 100.
 */
export async function updateBillTip(billId: string, tipPercentage: number): Promise<ActionResult<Bill>> {
  if (!Number.isInteger(tipPercentage) || tipPercentage < 0 || tipPercentage > 100) {
    return { ok: false, error: 'invalidTip' };
  }

  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('bills')
      .update({ tip_percentage: tipPercentage })
      .eq('bill_id', billId)
      .select()
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Updates the discount of a bill identified by billId: only the fields given, null for none.
 * A percentage (0 to 100) can have a cap; an amount can't, and there is one or the other.
 */
export async function updateBillDiscount(
  billId: string,
  { discount_percentage, discount_amount, discount_cap }: BillDiscount,
): Promise<ActionResult<Bill>> {
  // Only these three: the call comes from a browser and could carry any other column
  const patch = { discount_percentage, discount_amount, discount_cap };
  if (!isValidDiscount(patch)) {
    return { ok: false, error: 'invalidDiscount' };
  }

  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('bills')
      .update(patch)
      .eq('bill_id', billId)
      .select()
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Sets who paid the venue, one of the bill's participants, or null for nobody yet.
 */
export async function updateBillPayer(billId: string, payerId: string | null): Promise<ActionResult<Bill>> {
  try {
    const supabase = await sessionClient();
    const { data, error } = await supabase
      .from('bills')
      .update({ payer_id: payerId })
      .eq('bill_id', billId)
      .select()
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data };
  } catch (err) {
    return failed(err);
  }
}

/**
 * Deletes a bill identified by billId.
 * Cascade deletes items, participants, and item_participants via DB constraints.
 */
export async function deleteBill(billId: string): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    const { error } = await supabase
      .from('bills')
      .delete()
      .eq('bill_id', billId)
      // An error when it deletes nothing: the policies hide a bill from everyone but its organizer
      .select('bill_id')
      .single();

    if (error) {
      return failed(error);
    }

    return { ok: true, data: null };
  } catch (err) {
    return failed(err);
  }
}

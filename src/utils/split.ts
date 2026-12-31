import type { Assignment, Split, Units, ViewItem } from '@/types/index';

/** What says how an item is split: the rest of it doesn't matter here. */
type SplitItem = Assignment & Pick<ViewItem, 'quantity'>;

/** One of an item's quantity, split among its own people. */
export interface Portion {
  number: number;
  ids: string[];
}

/** How many units of an item somebody who had it had: one unless stated. */
export function unitsOf(item: Pick<Assignment, 'units'>, participantId: string): number {
  return item.units?.[participantId] ?? 1;
}

/** Without the ones, and without those who didn't have it. */
export const onlyUneven = (units: Units, ids: string[]): Units =>
  Object.fromEntries(Object.entries(units).filter(([id, count]) => count !== 1 && ids.includes(id)));

/** How an item is split. A database behind the app doesn't say it: there, uneven units do. */
export function splitOf({ split, units, assignee_ids }: Assignment): Split {
  return split ?? (Object.keys(onlyUneven(units ?? {}, assignee_ids)).length > 0 ? 'units' : 'equal');
}

/**
 * The portions of an item, in order: as many as its quantity. After the quantity is lowered, one beyond it counts for as
 * long as it has people, in the place of an empty one if there is any. So there are more only when too many have people.
 */
export function portionsOf({ quantity, assignee_ids, portions = {} }: SplitItem): Portion[] {
  const last = Math.max(quantity, ...assignee_ids.flatMap((id) => portions[id] ?? []));
  const all = Array.from({ length: last }, (_, i) => ({ number: i + 1, ids: assignee_ids.filter((id) => portions[id]?.includes(i + 1)) }));
  while (all.length > quantity) {
    const empty = all.findLastIndex((portion) => portion.ids.length === 0);
    if (empty < 0) {
      break;
    }
    all.splice(empty, 1);
  }
  return all;
}

/** How much of the quantity somebody has. More than there is when the quantity was lowered afterwards. */
export function givenOf(item: SplitItem): number {
  switch (splitOf(item)) {
    case 'units': return item.assignee_ids.reduce((all, id) => all + unitsOf(item, id), 0);
    case 'portions': return portionsOf(item).filter((portion) => portion.ids.length > 0).length;
    case 'equal': return item.assignee_ids.length > 0 ? item.quantity : 0;
  }
}

function leastCommonMultiple(a: bigint, b: bigint): bigint {
  let [divisor, rest] = [a, b];
  while (rest > 0) {
    [divisor, rest] = [rest, divisor % rest];
  }
  return (a / divisor) * b;
}

/** Each participant's part of an item, as a number of `outOf`. What they don't add up to is nobody's. */
export function splitParts(item: SplitItem): { of: Map<string, bigint>; outOf: bigint } {
  const ids = item.assignee_ids;
  switch (splitOf(item)) {
    case 'equal':
      return { of: new Map(ids.map((id) => [id, BigInt(1)])), outOf: BigInt(ids.length || 1) };
    case 'units':
      // In proportion when more were given than there are
      return { of: new Map(ids.map((id) => [id, BigInt(unitsOf(item, id))])), outOf: BigInt(Math.max(item.quantity, givenOf(item))) };
    case 'portions': {
      const portions = portionsOf(item);
      const each = portions.reduce((all, portion) => leastCommonMultiple(all, BigInt(portion.ids.length || 1)), BigInt(1));
      const of = new Map<string, bigint>();
      for (const portion of portions) {
        portion.ids.forEach((id) => { of.set(id, (of.get(id) ?? BigInt(0)) + each / BigInt(portion.ids.length)); });
      }
      return { of, outOf: each * BigInt(portions.length) };
    }
  }
}

/** With this many units for a participant; none takes them off. */
export function withUnits(item: Assignment, id: string, count: number): Partial<Assignment> {
  const others = item.assignee_ids.filter((other) => other !== id);
  const assignee_ids = count === 0 ? others : item.assignee_ids.includes(id) ? item.assignee_ids : [...others, id];
  const { [id]: _, ...units } = item.units ?? {};
  return { assignee_ids, units: count === 0 ? units : { ...units, [id]: count } };
}

/** With a participant in a portion, or out of it. */
export function togglePortion(item: Assignment, id: string, number: number): Partial<Assignment> {
  const { [id]: had = [], ...others } = item.portions ?? {};
  const now = had.includes(number) ? had.filter((other) => other !== number) : [...had, number].sort((a, b) => a - b);
  return {
    assignee_ids: now.length === 0 ? item.assignee_ids.filter((other) => other !== id) : [...new Set([...item.assignee_ids, id])],
    portions: now.length === 0 ? others : { ...others, [id]: now },
  };
}

/** The same item split another way, keeping who had what as far as the new way can say it. */
export function switchTo(item: SplitItem, split: Split): Required<Assignment> {
  const next = { split, assignee_ids: item.assignee_ids, units: {}, portions: {} };
  if (split === 'units') {
    // One each, unless there are more people than units: then nobody can say who had them
    return { ...next, assignee_ids: item.assignee_ids.length > item.quantity ? [] : item.assignee_ids };
  }
  if (split === 'portions') {
    if (splitOf(item) !== 'units') {
      return { ...next, assignee_ids: [] };
    }
    let last = 0;
    return { ...next, portions: Object.fromEntries(item.assignee_ids.map((id) => [id, Array.from({ length: unitsOf(item, id) }, () => ++last)])) };
  }
  return next;
}

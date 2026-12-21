import { EQUIP_SLOTS, getItem, isEquipment, type ItemId, type EquipmentDef } from '../data/items';
import type { Inventory } from '../systems/Inventory';

export const COLUMNS = 4;
export const PAGE_SIZE = COLUMNS * 4;
export const SLOT_COUNT = EQUIP_SLOTS.length;

/** Stacking is visual only. The inventory still trades and equips one copy at a time. */
export function bagStacks(items: readonly ItemId[]) {
  const counts = new Map<ItemId, number>();
  for (const id of items) counts.set(id, (counts.get(id) ?? 0) + 1);
  return Array.from(counts, ([id, count]) => ({ id, count }));
}

/** Keep the render layers and the stat comparison on the same proposed loadout. */
export function tryOn(inventory: Inventory, id?: ItemId): EquipmentDef[] | null {
  if (!id || !inventory.canEquip(id).ok) return null;
  const item = getItem(id);
  if (!isEquipment(item) || inventory.equippedIn(item.slot)?.id === id) return null;
  return [...inventory.equippedItems().filter((old) => old.slot !== item.slot), item];
}

// Equipment is a single column before the grid. Horizontal movement traverses
// the whole list, including page boundaries. Vertical movement stays in a column.
export function moveCursor(index: number, count: number, dx: number, dy: number) {
  const total = SLOT_COUNT + count;
  if (dx) return (index + dx + total) % total;
  if (index < SLOT_COUNT) return (index + dy + total) % total;
  const next = index + dy * COLUMNS;
  if (next < SLOT_COUNT) return SLOT_COUNT - 1;
  if (next >= total) return 0;
  return next;
}

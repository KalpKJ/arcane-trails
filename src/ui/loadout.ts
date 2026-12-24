import {
  EQUIP_SLOTS,
  getItem,
  isEquipment,
  type ItemId,
  type EquipSlot,
  type EquipmentDef,
} from '../data/items';
import type { Inventory } from '../systems/Inventory';

export const COLUMNS = 3;
export const PAGE_SIZE = COLUMNS * 3;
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

export const SECTIONS = [...EQUIP_SLOTS, 'material', 'key'] as const;
export type Section = (typeof SECTIONS)[number];
export const sectionName: Record<Section, string> = {
  weapon: 'Weapons',
  armour: 'Torso',
  head: 'Helmets & hoods',
  necklace: 'Necklaces',
  gloves: 'Gloves',
  ring: 'Rings',
  pants: 'Pants',
  boots: 'Boots',
  material: 'Herbs & loot',
  key: 'Quest items',
};
export function groupBag(items: readonly ItemId[]) {
  const sections = new Map<Section, ReturnType<typeof bagStacks>>();
  for (const stack of bagStacks(items)) {
    const item = getItem(stack.id);
    const section = isEquipment(item) ? item.slot : item.kind === 'remedy' ? 'material' : item.kind;
    const group = sections.get(section);
    if (group) group.push(stack);
    else sections.set(section, [stack]);
  }
  return sections;
}

// Slots form two columns. Move outwards to enter the bag, or press Enter
// to go directly to the first usable replacement.
export function moveCursor(index: number, count: number, dx: number, dy: number, slot: EquipSlot) {
  const rows = SLOT_COUNT / 2;
  if (index < SLOT_COUNT) {
    const column = index < rows ? 0 : 1;
    if (dx) {
      const across = index + dx * rows;
      if (across >= 0 && across < SLOT_COUNT) return across;
      return count ? SLOT_COUNT : index - column * rows + (1 - column) * rows;
    }
    return column * rows + (((index % rows) + dy + rows) % rows);
  }
  const next = index - SLOT_COUNT + (dx || dy * COLUMNS);
  if (next < 0 || next >= count) return EQUIP_SLOTS.indexOf(slot);
  return next + SLOT_COUNT;
}

import type { ClassDef } from '../data/classes';
import { EQUIP_SLOTS, getItem, type EquipSlot, type ItemDef, type ItemId } from '../data/items';

/** Share of carried gold dropped on defeat. It can be recovered from the satchel. */
export const DEATH_GOLD_PENALTY = 0.25;

export type EquipResult = { ok: true } | { ok: false; reason: string };

/** Gold, the item bag and equipped items. Pure logic, no Phaser dependency. */
export class Inventory {
  private goldAmount = 0;
  private readonly bag: ItemId[] = [];
  private readonly equipped: Record<EquipSlot, ItemId | null> = {
    weapon: null,
    armour: null,
    accessory: null,
  };

  constructor(private readonly classDef: ClassDef) {
    for (const id of classDef.startingGear) {
      this.add(id);
      this.equip(id);
    }
  }

  get gold(): number {
    return this.goldAmount;
  }

  /** Unequipped items, in the order they were picked up. */
  get items(): readonly ItemId[] {
    return this.bag;
  }

  addGold(amount: number): void {
    this.goldAmount += Math.max(0, Math.floor(amount));
  }

  /** Removes the defeat penalty from carried gold and returns how much was dropped. */
  dropGoldOnDeath(): number {
    const lost = Math.floor(this.goldAmount * DEATH_GOLD_PENALTY);
    this.goldAmount -= lost;
    return lost;
  }

  add(id: ItemId): void {
    this.bag.push(id);
  }

  equippedIn(slot: EquipSlot): ItemDef | null {
    const id = this.equipped[slot];
    return id ? getItem(id) : null;
  }

  equippedItems(): ItemDef[] {
    return EQUIP_SLOTS.flatMap((slot) => {
      const item = this.equippedIn(slot);
      return item ? [item] : [];
    });
  }

  /** Accepts an id or a definition (e.g. one read from the equipped list). */
  canEquip(itemOrId: ItemId | ItemDef): EquipResult {
    const item = typeof itemOrId === 'string' ? getItem(itemOrId) : itemOrId;
    if (item.weaponType && item.weaponType !== this.classDef.weapon) {
      const plural = item.weaponType === 'bow' ? 'Bows' : 'Staves';
      return { ok: false, reason: `${plural} can't be used by the ${this.classDef.name}` };
    }
    return { ok: true };
  }

  /** Equips an item from the bag. The previously equipped item goes back into the bag. */
  equip(id: ItemId): EquipResult {
    const index = this.bag.indexOf(id);
    if (index === -1) return { ok: false, reason: 'Item is not in the bag' };
    const check = this.canEquip(id);
    if (!check.ok) return check;

    const slot = getItem(id).slot;
    this.bag.splice(index, 1);
    const previous = this.equipped[slot];
    if (previous) this.bag.push(previous);
    this.equipped[slot] = id;
    return { ok: true };
  }
}

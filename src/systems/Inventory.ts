import { CLASSES, type ClassDef } from '../data/classes';
import {
  EQUIP_SLOTS,
  getItem,
  isEquipment,
  isItemId,
  type EquipmentDef,
  type EquipSlot,
  type ItemDef,
  type ItemId,
} from '../data/items';

export interface InventorySnapshot {
  gold: number;
  bag: string[];
  equipped: Record<EquipSlot, string | null>;
  /** Optional: saves from before potions existed have none. */
  potions?: number;
}

/** Health potions are a simple counter rather than bag items. */
export const MAX_POTIONS = 9;
export const STARTING_POTIONS = 2;

/** Share of carried gold dropped on defeat. It can be recovered from the satchel. */
export const DEATH_GOLD_PENALTY = 0.25;

export type EquipResult = { ok: true } | { ok: false; reason: string };

/** Gold, the item bag and equipped items. Pure logic, no Phaser dependency. */
export class Inventory {
  private goldAmount = 0;
  private potionCount = STARTING_POTIONS;
  private readonly bag: ItemId[] = [];
  private readonly equipped: Record<EquipSlot, ItemId | null> = {
    weapon: null,
    armour: null,
    ring: null,
    necklace: null,
    head: null,
    pants: null,
    boots: null,
    gloves: null,
  };

  constructor(private readonly classDef: ClassDef) {
    for (const id of classDef.startingGear) {
      this.add(id);
      this.equip(id);
    }
  }

  /**
   * Restores saved contents. Unknown item ids are dropped, and an equipped item this class
   * can't use goes back into the bag, so a hand-edited or outdated save can't break the game.
   */
  static restore(classDef: ClassDef, saved: InventorySnapshot): Inventory {
    const inventory = new Inventory(classDef);
    inventory.goldAmount = Math.max(0, Math.floor(saved.gold));
    inventory.potionCount = Math.max(0, Math.min(MAX_POTIONS, Math.floor(saved.potions ?? 0)));
    inventory.bag.length = 0;
    for (const slot of EQUIP_SLOTS) inventory.equipped[slot] = null;

    inventory.bag.push(...saved.bag.filter(isItemId));
    for (const slot of EQUIP_SLOTS) {
      const id = saved.equipped[slot];
      if (!isItemId(id)) continue;
      const restored = getItem(id);
      if (isEquipment(restored) && restored.slot === slot && inventory.canEquip(id).ok) {
        inventory.equipped[slot] = id;
      } else inventory.bag.push(id);
    }
    return inventory;
  }

  toJSON(): InventorySnapshot {
    return {
      gold: this.goldAmount,
      bag: [...this.bag],
      equipped: { ...this.equipped },
      potions: this.potionCount,
    };
  }

  get potions(): number {
    return this.potionCount;
  }

  /** Adds potions up to the carry limit and returns how many fit. */
  addPotions(count: number): number {
    const added = Math.max(0, Math.min(count, MAX_POTIONS - this.potionCount));
    this.potionCount += added;
    return added;
  }

  /** Uses one potion if there is one. */
  usePotion(): boolean {
    if (this.potionCount <= 0) return false;
    this.potionCount--;
    return true;
  }

  get gold(): number {
    return this.goldAmount;
  }

  /** Spends gold if there is enough and returns whether it was spent. */
  spendGold(amount: number): boolean {
    if (amount < 0 || amount > this.goldAmount) return false;
    this.goldAmount -= amount;
    return true;
  }

  /** Removes one copy of an item from the bag. Returns false if it isn't there. */
  remove(id: ItemId): boolean {
    const index = this.bag.indexOf(id);
    if (index === -1) return false;
    this.bag.splice(index, 1);
    return true;
  }

  /** How many copies of an item are in the bag. */
  count(id: ItemId): number {
    return this.bag.filter((item) => item === id).length;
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

  equippedIn(slot: EquipSlot): EquipmentDef | null {
    const id = this.equipped[slot];
    if (!id) return null;
    const item = getItem(id);
    // Only equipment ever reaches a slot; the check keeps the type honest for callers.
    return isEquipment(item) ? item : null;
  }

  equippedItems(): EquipmentDef[] {
    return EQUIP_SLOTS.flatMap((slot) => {
      const item = this.equippedIn(slot);
      return item ? [item] : [];
    });
  }

  /** Accepts an id or a definition (e.g. one read from the equipped list). */
  canEquip(itemOrId: ItemId | ItemDef): EquipResult {
    const item = typeof itemOrId === 'string' ? getItem(itemOrId) : itemOrId;
    if (!isEquipment(item)) {
      return { ok: false, reason: `${item.name} is not something you can wear` };
    }
    if (item.forClass && item.forClass !== this.classDef.id) {
      return { ok: false, reason: `Only ${CLASSES[item.forClass].name}s can use this` };
    }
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

    const item = getItem(id);
    if (!isEquipment(item)) return { ok: false, reason: 'Item cannot be equipped' };
    const slot = item.slot;
    this.bag.splice(index, 1);
    const previous = this.equipped[slot];
    if (previous) this.bag.push(previous);
    this.equipped[slot] = id;
    return { ok: true };
  }
}

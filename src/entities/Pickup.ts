import Phaser from 'phaser';
import { TextureKey } from '../assets';
import { getItem, isEquipment, type EquipSlot, type ItemDef, type ItemId } from '../data/items';
import { distance, normalize, type Vec2 } from '../utils/vector';

export type PickupContents =
  | { kind: 'gold'; amount: number }
  | { kind: 'item'; id: ItemId }
  | { kind: 'potion' }
  /** Gold dropped on defeat. Doesn't expire or fly to the player. */
  | { kind: 'satchel'; amount: number };

const MAGNET_RADIUS = 36;
const MAGNET_SPEED = 160;
/** Short delay before a fresh drop can be collected, so it visibly pops out first. */
const COLLECT_DELAY_MS = 350;
const COIN_LIFETIME_MS = 30_000;
const BLINK_BEFORE_EXPIRY_MS = 5_000;

const ITEM_ICONS: Record<EquipSlot, string> = {
  weapon: TextureKey.ItemWeapon,
  armour: TextureKey.ItemArmour,
  necklace: TextureKey.ItemAccessory,
  ring: TextureKey.ItemAccessory,
  head: TextureKey.ItemArmour,
  pants: TextureKey.ItemArmour,
  boots: TextureKey.ItemArmour,
  gloves: TextureKey.ItemArmour,
};

/**
 * The artwork for an item. `size` picks between the 32px icon the inventory has room for
 * and the 20px one that lies on the ground, where the full size is nearly as tall as the
 * chest it fell out of. Items drawn before the real art existed fall back to a generated
 * slot icon, tinted; those return a tint, the drawn ones return white (no tint).
 */
export function iconForItem(
  itemOrId: ItemId | ItemDef,
  size: 'ground' | 'full' = 'full',
): { texture: string; tint: number } {
  const item = typeof itemOrId === 'string' ? getItem(itemOrId) : itemOrId;
  if (item.icon) {
    return { texture: size === 'ground' ? `${item.icon}-small` : item.icon, tint: 0xffffff };
  }
  return { texture: ITEM_ICONS[isEquipment(item) ? item.slot : 'necklace'], tint: item.tint };
}

/** Something lying on the ground that the player collects by walking over it. */
export class Pickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly collectableAt: number;
  private readonly expiresAt: number;
  /** While set, the magnet is paused (e.g. a potion the player has no room for). */
  private suppressMagnetUntil = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly contents: PickupContents,
  ) {
    super(scene, x, y, textureFor(contents));
    if (contents.kind === 'item') this.setTint(iconForItem(contents.id).tint);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setCircle(5, this.width / 2 - 5, this.height / 2 - 5);

    const now = scene.time.now;
    this.collectableAt = now + COLLECT_DELAY_MS;
    this.expiresAt = contents.kind === 'gold' ? now + COIN_LIFETIME_MS : Infinity;
  }

  get canBeCollected(): boolean {
    return this.active && this.scene.time.now >= this.collectableAt;
  }

  override update(time: number, player: Vec2): void {
    if (!this.active) return;

    if (time >= this.expiresAt) {
      this.destroy();
      return;
    }
    if (this.expiresAt - time < BLINK_BEFORE_EXPIRY_MS) {
      this.setVisible(Math.floor(time / 120) % 2 === 0);
    }

    // Coins and items drift to a nearby player so collecting doesn't need pixel precision.
    const magnetic =
      this.contents.kind !== 'satchel' &&
      time >= this.collectableAt &&
      time >= this.suppressMagnetUntil;
    if (magnetic && distance(this, player) < MAGNET_RADIUS) {
      const toward = normalize({ x: player.x - this.x, y: player.y - this.y });
      this.setVelocity(toward.x * MAGNET_SPEED, toward.y * MAGNET_SPEED);
    } else {
      this.body.velocity.scale(0.85);
    }
    this.setDepth(this.y - 4);
  }

  /** Pause the magnet briefly: the player declined this drop (e.g. a full potion pouch). */
  decline(): void {
    this.suppressMagnetUntil = this.scene.time.now + 1500;
    this.body.velocity.scale(0.2);
  }

  /**
   * A little hop out of the enemy or chest so drops read as "loot".
   * Call after adding the pickup to a physics group: adding resets the body's velocity.
   */
  popOut(): void {
    const angle = Math.random() * Math.PI * 2;
    const spread = this.contents.kind === 'satchel' ? 0 : 90;
    this.setVelocity(Math.cos(angle) * spread, Math.sin(angle) * spread);
    this.scene.tweens.add({
      targets: this,
      scale: { from: 0.4, to: 1 },
      duration: 250,
      ease: 'Back.Out',
    });
  }
}

function textureFor(contents: PickupContents): string {
  switch (contents.kind) {
    case 'gold':
      return TextureKey.Coin;
    case 'satchel':
      return TextureKey.Satchel;
    case 'potion':
      return TextureKey.Potion;
    case 'item':
      return iconForItem(contents.id, 'ground').texture;
  }
}

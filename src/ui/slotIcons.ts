import { TextureKey } from '../assets';

/** The drawn ability symbols, by file name under assets/sprites/items. */
export const SLOT_ICON_ART = [
  'arcane-bolt',
  'fireball',
  'arrow',
  'piercing-arrow',
  'light-orb',
  'potion',
] as const;

/**
 * A slot shows the projectile it fires, and a projectile's texture is a few pixels of
 * generated art meant to be seen in flight. These are the drawn symbols that stand in
 * for them in the HUD; anything without one keeps the texture it asked for.
 */
const SLOT_ICONS: Record<string, string> = {
  [TextureKey.ArcaneBolt]: 'icon-arcane-bolt',
  [TextureKey.Fireball]: 'icon-fireball',
  [TextureKey.Arrow]: 'icon-arrow',
  [TextureKey.PiercingArrow]: 'icon-piercing-arrow',
  [TextureKey.LightOrb]: 'icon-light-orb',
  [TextureKey.Potion]: 'icon-potion',
};

export const slotIcon = (texture: string): string => SLOT_ICONS[texture] ?? texture;

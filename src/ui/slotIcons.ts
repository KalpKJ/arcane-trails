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
 * A slot names the projectile it fires, whose own sheet is drawn to be seen in flight. These
 * symbols stand in for it in the HUD; anything without one keeps the texture it asked for.
 */
const SLOT_ICONS: Record<string, string> = {
  [TextureKey.ArcaneBolt]: 'icon-arcane-bolt',
  [TextureKey.Fireball]: 'icon-fireball',
  [TextureKey.Arrow]: 'icon-arrow',
  [TextureKey.PiercingArrow]: 'icon-piercing-arrow',
  [TextureKey.LightOrb]: 'icon-light-orb',
};

export const slotIcon = (texture: string): string => SLOT_ICONS[texture] ?? texture;

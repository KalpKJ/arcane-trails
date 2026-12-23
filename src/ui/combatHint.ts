import { keyFor } from './keys';

export function combatHint(learned: boolean) {
  const ability = learned ? `   ${keyFor('ability1')} ability` : '';
  return (
    `${keyFor('attack')}/Left-click attack${ability}   ${keyFor('dodge')} dodge   ${keyFor('potion')} potion\n` +
    `${keyFor('interact')} talk/open   ${keyFor('inventory')} inventory   Esc menu   M mute`
  );
}

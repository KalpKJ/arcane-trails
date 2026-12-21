import { keyFor } from './keys';

export function combatHint(learned: boolean) {
  const ability = learned ? `   ${keyFor('ability1')}/Right-click ability` : '';
  return (
    `${keyFor('attack')}/Click attack${ability}   ${keyFor('dodge')} dodge   ${keyFor('potion')} potion\n` +
    `${keyFor('interact')} talk/open   ${keyFor('inventory')} inventory   Esc menu   M mute`
  );
}

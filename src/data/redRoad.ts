import type { QuestLog } from '../systems/QuestLog';

export const HEARD_GREY = 'redwash:heard-grey';
export const RESCUE = 'redwash:recovering';

export function followsVoice(quests: QuestLog) {
  const next = quests.currentObjective('the-red-road');
  return next?.type === 'find' && next.clues.includes('steps-door');
}

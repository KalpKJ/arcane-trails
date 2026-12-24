import type { EnemyId } from '../data/enemies';
import type { ClueId } from '../data/clues';
import type { ItemId } from '../data/items';
import { isQuestId, QUESTS, type NpcId, type Objective, type QuestId } from '../data/quests';

/** Something that happened in the world that might advance a quest. */
export type QuestEvent =
  | { type: 'kill'; enemyId: EnemyId }
  | { type: 'reach'; zone: string }
  /** How many of an item the bag holds now, rather than how many were just picked up. */
  | { type: 'collect'; itemId: ItemId; have: number }
  /** Every clue read so far. */
  | { type: 'find'; read: ReadonlySet<ClueId> }
  | { type: 'talk'; npcId: NpcId };

export interface QuestProgress {
  /** Index of the current objective. Equal to the objective count once complete. */
  step: number;
  /** Progress on the current objective (e.g. kills so far). */
  count: number;
  complete: boolean;
}

export type QuestStatus = 'not-started' | 'active' | 'complete';

export interface QuestUpdate {
  questId: QuestId;
  kind: 'progress' | 'step' | 'complete';
}

/** Tracks which quests are active and how far along they are. Pure logic. */
export class QuestLog {
  private readonly quests = new Map<QuestId, QuestProgress>();

  status(id: QuestId): QuestStatus {
    const progress = this.quests.get(id);
    if (!progress) return 'not-started';
    return progress.complete ? 'complete' : 'active';
  }

  progress(id: QuestId): Readonly<QuestProgress> | undefined {
    return this.quests.get(id);
  }

  /** The objective the player is working on, or null if the quest isn't active. */
  currentObjective(id: QuestId): Objective | null {
    const progress = this.quests.get(id);
    if (!progress || progress.complete) return null;
    return QUESTS[id].objectives[progress.step] ?? null;
  }

  /** True when the quest is waiting for the player to talk to this NPC. */
  isWaitingOn(id: QuestId, npcId: NpcId): boolean {
    const objective = this.currentObjective(id);
    return objective?.type === 'talk' && objective.npcId === npcId;
  }

  activeQuests(): QuestId[] {
    return [...this.quests.entries()].filter(([, p]) => !p.complete).map(([id]) => id);
  }

  /** The story contracts in hand, leaving out favours. At most one, unless a save says otherwise. */
  activeContracts(): QuestId[] {
    return this.activeQuests().filter((id) => !QUESTS[id].side);
  }

  /** Items open objectives are asking for, and which enemy is carrying them. */
  collecting(): { itemId: ItemId; from: EnemyId }[] {
    return this.activeQuests().flatMap((id) => {
      const objective = this.currentObjective(id);
      return objective?.type === 'collect' ? [objective] : [];
    });
  }

  /** How many of an item are spoken for by quests still running, so they are not sold off. */
  promised(itemId: ItemId): number {
    return this.activeQuests().reduce((total, id) => {
      const objective = QUESTS[id].objectives.find((o) => o.type === 'talk' && o.hands);
      const hands = objective?.type === 'talk' ? objective.hands : undefined;
      return total + (hands?.itemId === itemId ? hands.count : 0);
    }, 0);
  }

  /**
   * Starts a quest. Returns false if it was already started or finished, or if another
   * quest is still running: the player carries one contract at a time, so objectives can
   * never arrive interleaved and out of story order. Favours are exempt.
   */
  start(id: QuestId): boolean {
    if (this.quests.has(id)) return false;
    if (!QUESTS[id].side && this.activeContracts().length > 0) return false;
    this.quests.set(id, { step: 0, count: 0, complete: false });
    return true;
  }

  /** Feeds an event to every active quest and reports what changed. */
  notify(event: QuestEvent): QuestUpdate[] {
    const updates: QuestUpdate[] = [];
    for (const [questId, progress] of this.quests) {
      if (progress.complete) continue;
      const objective = QUESTS[questId].objectives[progress.step];
      if (!objective || !matches(objective, event)) continue;

      const needed = 'count' in objective ? objective.count : 1;
      const total =
        event.type === 'collect'
          ? event.have
          : event.type === 'find' && objective.type === 'find'
            ? objective.clues.filter((id) => event.read.has(id)).length
            : null;
      if (total !== null) {
        const have = Math.min(total, needed);
        if (have === progress.count) continue;
        progress.count = have;
      } else progress.count++;
      if (progress.count < needed) {
        updates.push({ questId, kind: 'progress' });
        continue;
      }
      progress.step++;
      progress.count = 0;
      if (progress.step >= QUESTS[questId].objectives.length) {
        progress.complete = true;
        updates.push({ questId, kind: 'complete' });
      } else {
        updates.push({ questId, kind: 'step' });
      }
    }
    return updates;
  }

  toJSON(): Record<string, QuestProgress> {
    return Object.fromEntries([...this.quests.entries()].map(([id, p]) => [id, { ...p }]));
  }

  /** Restores saved progress, skipping quests that no longer exist. */
  static fromJSON(data: Record<string, QuestProgress>): QuestLog {
    const log = new QuestLog();
    for (const [id, progress] of Object.entries(data)) {
      if (!isQuestId(id)) continue;
      const max = QUESTS[id].objectives.length;
      const step = Math.max(0, Math.min(max, Math.floor(progress.step)));
      log.quests.set(id, {
        step,
        count: Math.max(0, Math.floor(progress.count)),
        complete: step >= max || progress.complete === true,
      });
    }
    return log;
  }
}

function matches(objective: Objective, event: QuestEvent): boolean {
  switch (objective.type) {
    case 'kill':
      return event.type === 'kill' && event.enemyId === objective.enemyId;
    case 'collect':
      return event.type === 'collect' && event.itemId === objective.itemId;
    case 'find':
      return event.type === 'find';
    case 'reach':
      return event.type === 'reach' && event.zone === objective.zone;
    case 'talk':
      return event.type === 'talk' && event.npcId === objective.npcId;
  }
}

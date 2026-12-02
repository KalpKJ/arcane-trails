/** Events sent on `game.events` so scenes (e.g. World -> HUD) can talk without importing each other. */
export const GameEvent = {
  /** (status: PlayerStatus) - sent every frame. */
  PlayerStatus: 'player-status',
  PlayerDied: 'player-died',
  PlayerRespawned: 'player-respawned',
  /** (text: string, colour?: string) - a short message near the top of the screen. */
  Toast: 'toast',
  /** (level: number) */
  LevelUp: 'level-up',
  /** (tracker: QuestTracker | null) - the quest shown on the HUD. */
  QuestTracker: 'quest-tracker',
  /** (name: string) - the player entered a new area. */
  AreaEntered: 'area-entered',
} as const;

/** What the HUD shows for the tracked quest. */
export interface QuestTracker {
  name: string;
  objective: string;
}

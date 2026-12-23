/** Events sent on `game.events` so scenes (e.g. World -> HUD) can talk without importing each other. */
export const GameEvent = {
  /** A native menu may intercept key releases without blurring the window. */
  InputInterrupted: 'input-interrupted',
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
  /** (name: string, map: MapId) - the player entered a new area. */
  AreaEntered: 'area-entered',
  /** (bar: BossBar | null) - show, update or hide the boss health bar. */
  BossBar: 'boss-bar',
} as const;

/** Boss health bar contents. */
export interface BossBar {
  name: string;
  /** Health remaining, 0..1. */
  ratio: number;
}

/** What the HUD shows for the tracked quest. */
export interface QuestTracker {
  name: string;
  objective: string;
}

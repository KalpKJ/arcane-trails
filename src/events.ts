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
} as const;

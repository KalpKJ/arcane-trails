/** Events sent on `game.events` so scenes (e.g. World -> HUD) can talk without importing each other. */
export const GameEvent = {
  /** (status: PlayerStatus) - sent every frame. */
  PlayerStatus: 'player-status',
  PlayerDied: 'player-died',
  PlayerRespawned: 'player-respawned',
} as const;

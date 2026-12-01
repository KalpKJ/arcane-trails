/** Events sent on `game.events` so scenes (e.g. World -> HUD) can talk without importing each other. */
export const GameEvent = {
  /** (current: number, max: number) */
  PlayerHealthChanged: 'player-health-changed',
  PlayerDied: 'player-died',
  PlayerRespawned: 'player-respawned',
} as const;

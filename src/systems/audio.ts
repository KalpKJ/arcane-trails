import Phaser from 'phaser';
import type { SoundKey } from '../assets';

const MUTE_STORAGE_KEY = 'arcane-trails:muted';

/** Plays a sound effect with slight random pitch so repeated sounds don't feel robotic. */
export function playSfx(scene: Phaser.Scene, key: SoundKey, volume = 0.5): void {
  scene.sound.play(key, { volume, detune: Phaser.Math.Between(-80, 80) });
}

export function loadMutePreference(game: Phaser.Game): void {
  game.sound.mute = readStorage() === 'true';
}

export function toggleMute(game: Phaser.Game): boolean {
  game.sound.mute = !game.sound.mute;
  writeStorage(String(game.sound.mute));
  return game.sound.mute;
}

// localStorage can throw (privacy mode, embedded iframes); sound settings are not worth crashing for.
function readStorage(): string | null {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value: string): void {
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, value);
  } catch {
    // Ignore: the setting just won't persist.
  }
}

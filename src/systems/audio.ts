import Phaser from 'phaser';
import type { SoundKey } from '../assets';
import { settings } from './settings';

/** Plays a sound effect with slight random pitch so repeated sounds don't feel robotic. */
export function playSfx(scene: Phaser.Scene, key: SoundKey, volume = 0.5): void {
  const sfxVolume = settings.get().sfxVolume;
  if (sfxVolume <= 0) return;
  scene.sound.play(key, { volume: volume * sfxVolume, detune: Phaser.Math.Between(-80, 80) });
}

/** Keeps Phaser's global mute in sync with the settings. Call once at startup. */
export function bindAudioSettings(game: Phaser.Game): void {
  game.sound.mute = settings.get().muted;
  settings.subscribe((next) => {
    game.sound.mute = next.muted;
  });
}

export function toggleMute(): boolean {
  const muted = !settings.get().muted;
  settings.update({ muted });
  return muted;
}

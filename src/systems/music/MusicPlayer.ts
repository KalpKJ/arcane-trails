import type Phaser from 'phaser';
import { TRACKS, type Drum, type TrackId, type Voice, type Wave } from '../../data/music';
import { settings } from '../settings';
import { midiToFrequency, parsePattern, type NoteEvent } from './pattern';

/** How far ahead notes are scheduled, and how often the scheduler runs. */
const LOOKAHEAD_S = 0.15;
const TICK_MS = 40;
const CROSSFADE_S = 1.2;
/** Music sits under the sound effects. */
const MUSIC_LEVEL = 0.35;

interface PreparedVoice {
  sound: Wave | Drum;
  volume: number;
  events: NoteEvent[];
}

interface Playing {
  id: TrackId;
  gain: GainNode;
  voices: PreparedVoice[];
  steps: number;
  stepSeconds: number;
  /** AudioContext time of step 0 of the current loop. */
  loopStart: number;
  /** Next step to schedule. */
  nextStep: number;
}

/**
 * Plays the chiptune tracks from data/music.ts live with Web Audio oscillators, so the music
 * costs no download. Notes are scheduled slightly ahead on the audio clock, which keeps the
 * timing steady even if a frame is slow. Routed through Phaser's output, so mute applies.
 */
export class MusicPlayer {
  private readonly context: AudioContext | null;
  private readonly output: GainNode | null = null;
  private readonly noise: AudioBuffer | null = null;
  private current: Playing | null = null;
  private timer: number | null = null;

  constructor(game: Phaser.Game) {
    const manager = game.sound as Partial<Phaser.Sound.WebAudioSoundManager>;
    // Without Web Audio (very old browsers, or audio disabled) the game simply has no music.
    this.context = manager.context ?? null;
    if (!this.context || !manager.destination) return;

    this.output = this.context.createGain();
    this.output.connect(manager.destination);
    this.applyVolume(settings.get().musicVolume);
    settings.subscribe((next) => this.applyVolume(next.musicVolume));
    this.noise = this.createNoise(this.context);
  }

  /** Switches to a track, crossfading from the current one. Does nothing if already playing. */
  play(id: TrackId): void {
    const ctx = this.context;
    if (!ctx || !this.output || this.current?.id === id) return;

    const now = ctx.currentTime;
    if (this.current) this.fadeOut(this.current, now);

    const track = TRACKS[id];
    const voices = track.voices.map((voice: Voice) => ({
      sound: voice.sound,
      volume: voice.volume,
      events: parsePattern(voice.pattern).events,
    }));
    const steps = parsePattern(track.voices[0]?.pattern ?? '').steps;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + CROSSFADE_S);
    gain.connect(this.output);

    this.current = {
      id,
      gain,
      voices,
      steps,
      // Eighth notes: two steps per beat.
      stepSeconds: 60 / track.bpm / 2,
      loopStart: now + 0.05,
      nextStep: 0,
    };
    this.timer ??= window.setInterval(() => this.schedule(), TICK_MS);
  }

  stop(): void {
    if (this.current && this.context) this.fadeOut(this.current, this.context.currentTime);
    this.current = null;
  }

  private applyVolume(volume: number): void {
    if (this.output && this.context) {
      this.output.gain.setTargetAtTime(volume * MUSIC_LEVEL, this.context.currentTime, 0.05);
    }
  }

  private fadeOut(playing: Playing, now: number): void {
    playing.gain.gain.cancelScheduledValues(now);
    playing.gain.gain.setValueAtTime(playing.gain.gain.value, now);
    playing.gain.gain.linearRampToValueAtTime(0, now + CROSSFADE_S);
    window.setTimeout(() => playing.gain.disconnect(), (CROSSFADE_S + 0.5) * 1000);
  }

  /** Schedules every note that starts within the lookahead window. */
  private schedule(): void {
    const ctx = this.context;
    const playing = this.current;
    if (!ctx || !playing || playing.steps === 0) return;
    // While the browser keeps audio suspended (before the first click), the clock stands still.
    if (ctx.state !== 'running') return;

    const horizon = ctx.currentTime + LOOKAHEAD_S;
    // If the tab was in the background, skip ahead instead of playing a burst of late notes.
    if (playing.loopStart + playing.nextStep * playing.stepSeconds < ctx.currentTime - 0.5) {
      playing.loopStart = ctx.currentTime;
      playing.nextStep = 0;
    }

    while (playing.loopStart + playing.nextStep * playing.stepSeconds < horizon) {
      const time = playing.loopStart + playing.nextStep * playing.stepSeconds;
      for (const voice of playing.voices) {
        for (const event of voice.events) {
          if (event.step === playing.nextStep) this.playEvent(voice, event, time, playing);
        }
      }
      playing.nextStep++;
      if (playing.nextStep >= playing.steps) {
        playing.nextStep = 0;
        playing.loopStart += playing.steps * playing.stepSeconds;
      }
    }
  }

  private playEvent(voice: PreparedVoice, event: NoteEvent, time: number, playing: Playing): void {
    const duration = event.length * playing.stepSeconds;
    if (voice.sound === 'kick' || voice.sound === 'snare' || voice.sound === 'hat') {
      this.playDrum(voice.sound, voice.volume, time, playing.gain);
    } else if (event.midi !== null) {
      this.playNote(voice.sound, event.midi, voice.volume, time, duration, playing.gain);
    }
  }

  private playNote(
    wave: Wave,
    midi: number,
    volume: number,
    time: number,
    duration: number,
    destination: AudioNode,
  ): void {
    const ctx = this.context!;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToFrequency(midi), time);
    const env = ctx.createGain();
    // Short attack, hold, then a gentle release so notes don't click.
    const release = Math.min(0.12, duration * 0.4);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + 0.01);
    env.gain.setValueAtTime(volume, time + duration - release);
    env.gain.linearRampToValueAtTime(0, time + duration);
    osc.connect(env).connect(destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playDrum(drum: Drum, volume: number, time: number, destination: AudioNode): void {
    const ctx = this.context!;
    const env = ctx.createGain();
    env.connect(destination);

    if (drum === 'kick') {
      // A sine that drops in pitch quickly reads as a kick drum.
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
      env.gain.setValueAtTime(volume, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(env);
      osc.start(time);
      osc.stop(time + 0.2);
      return;
    }

    if (!this.noise) return;
    // Snare and hat are filtered noise bursts of different lengths.
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = drum === 'hat' ? 'highpass' : 'bandpass';
    filter.frequency.value = drum === 'hat' ? 7000 : 1800;
    const length = drum === 'hat' ? 0.04 : 0.14;
    env.gain.setValueAtTime(volume, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + length);
    source.connect(filter).connect(env);
    source.start(time);
    source.stop(time + length + 0.02);
  }

  private createNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}

const REGISTRY_KEY = 'music-player';

/** The game's single music player, created on first use. */
export function getMusic(game: Phaser.Game): MusicPlayer {
  let player = game.registry.get(REGISTRY_KEY) as MusicPlayer | undefined;
  if (!player) {
    player = new MusicPlayer(game);
    game.registry.set(REGISTRY_KEY, player);
  }
  return player;
}

import Phaser from 'phaser';
import { SoundKey, TextureKey as Art } from '../../assets';
import { characterAnim, CHANNEL_ANIM } from '../../entities/animations';
import { LIGHT_DEPTH, shockwave } from '../../entities/combatFx';
import type { Player } from '../../entities/Player';
import { playSfx } from '../../systems/audio';
import type { DialogueSceneData } from '../DialogueScene';
import type { Direction, Vec2 } from '../../utils/vector';

type Speak = (data: DialogueSceneData) => void;
const VIOLET = 0xca75ee;
const GOLD = 0xffdf8c;

/** Per-map actors. All timers, dialogue continuations and tweens belong to the
 * world scene so a pause or checkpoint jump cannot advance another map's fight. */
export class RedwashRescue {
  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private speak: Speak,
  ) {}
  private after(ms: number, fn: () => void) {
    this.scene.time.delayedCall(ms, fn);
  }
  private walk(
    actor: Phaser.GameObjects.Sprite,
    sheet: string,
    dir: Direction,
    x: number,
    y: number,
    duration: number,
    done?: () => void,
  ) {
    actor.play(characterAnim.walk(sheet, dir));
    this.scene.tweens.add({
      targets: actor,
      x,
      y,
      duration,
      onComplete: () => {
        actor.play(characterAnim.idle(sheet, dir));
        done?.();
      },
    });
  }

  private bolt(from: Vec2, to: Vec2, colour: number, ms: number, art?: string) {
    const s = this.scene;
    const light = s.add
      .image(from.x, from.y, Art.LightGlow)
      .setTint(colour)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.19)
      .setAlpha(0.66)
      .setDepth(LIGHT_DEPTH);
    const core = art
      ? s.add.image(from.x, from.y, art)
      : s.add.rectangle(from.x, from.y, 6, 6, colour);
    core.setRotation(Math.atan2(to.y - from.y, to.x - from.x)).setDepth(LIGHT_DEPTH + 1);
    s.tweens.add({
      targets: [light, core],
      x: to.x,
      y: to.y,
      duration: ms,
      onComplete: () => {
        light.destroy();
        core.destroy();
        shockwave(s, to.x, to.y, colour, 24, 260);
        playSfx(s, SoundKey.Hit, 0.48);
      },
    });
  }

  /** The hood faces right on the Glade sheet. Stage the recruit on that side. */
  confront(door: Vec2, blackout: () => void) {
    const s = this.scene,
      x = door.x,
      y = door.y;
    const cam = s.cameras.main;
    cam.stopFollow().pan(x, y + 54, 570, 'Sine.easeInOut');
    const grey = s.add
      .sprite(x - 27, y + 30, Art.GreyFigureChannel, 0)
      .setOrigin(0.5, 52 / 62)
      .setDepth(y + 30)
      .setAngle(15);
    const breathing = s.tweens.add({
      targets: grey,
      angle: 21,
      duration: 710,
      yoyo: true,
      repeat: -1,
    });
    const wound = s.add.ellipse(x - 30, y + 29, 13, 5, 0x711e2f, 0.92).setDepth(y + 28);
    const sheet = this.player.classDef.texture;
    const hero = s.add.sprite(this.player.x, this.player.y, sheet).setDepth(y + 74);
    this.player.setVisible(false);
    this.walk(hero, sheet, 'right', x + 21, y + 46, 590, () =>
      hero.play(characterAnim.idle(sheet, 'left')),
    );
    this.after(850, () =>
      this.speak({
        speaker: 'You',
        portrait: sheet,
        lines: [
          'You’re bleeding through your sleeve.',
          'You cut the Whisperroot. Those things in the mud started coming up when it died.',
        ],
        onClose: () =>
          this.after(180, () => {
            breathing.stop();
            s.tweens.add({ targets: grey, angle: 0, y: y + 24, duration: 420 });
            this.after(500, () =>
              this.speak({
                speaker: 'Man in grey',
                portrait: Art.GreyFigureChannel,
                lines: ['I know. One of them got my arm.', 'Step away from those stairs.'],
                onClose: () => this.after(180, exchange),
              }),
            );
          }),
      }),
    );
    const exchange = () => {
      const shot = this.player.classDef.basic.projectile;
      hero.play(characterAnim.attack(sheet, 'left'));
      this.after(165, () => {
        playSfx(s, shot.sound, 0.55);
        this.bolt(hero, { x: x - 13, y: y + 13 }, GOLD, 215, shot.texture);
        grey.play(CHANNEL_ANIM);
      });
      this.after(390, () => {
        hero.play(characterAnim.idle(sheet, 'left'));
        playSfx(s, SoundKey.BarrierOpen, 0.45);
        shockwave(s, x - 13, y + 13, VIOLET, 39, 420);
      });
      this.after(810, () => {
        this.bolt({ x: x - 22, y }, hero, VIOLET, 230);
        playSfx(s, SoundKey.Fireball, 0.5);
      });
      this.after(1040, () => {
        cam.shake(170, 0.009);
        playSfx(s, SoundKey.PlayerHurt, 0.55);
        s.tweens.add({
          targets: hero,
          x: x + 29,
          y: y + 69,
          angle: 68,
          duration: 310,
          ease: 'Quad.easeOut',
        });
        this.player.health.damage(this.player.health.current - 1);
      });
      this.after(1390, () => {
        const rowan = s.add.sprite(x + 2, y + 153, Art.NpcGuildmaster).setDepth(y + 75);
        this.walk(rowan, Art.NpcGuildmaster, 'up', x + 2, y + 46, 690, () =>
          rowan.play(characterAnim.idle(Art.NpcGuildmaster, 'left')),
        );
        this.after(180, () => this.bolt({ x: x - 22, y }, { x: x + 8, y: y + 39 }, VIOLET, 560));
        this.after(700, () => {
          shockwave(s, x + 8, y + 39, GOLD, 43, 470);
          playSfx(s, SoundKey.Crystal, 0.7);
        });
        // Rowan plants his feet and drives the ward back at the caster.
        this.after(795, () => {
          s.tweens.add({ targets: rowan, x: '-=6', angle: -9, duration: 165, yoyo: true });
        });
        this.after(950, () => {
          playSfx(s, SoundKey.Bolt, 0.6);
          this.bolt(rowan, { x: x - 25, y: y + 8 }, GOLD, 250);
        });
        this.after(1200, () => {
          grey.stop().setFrame(0);
          cam.shake(220, 0.009);
          s.tweens.add({ targets: [grey, wound], x: '-=6', duration: 220, ease: 'Quad.easeOut' });
          s.tweens.add({ targets: grey, angle: 22, duration: 310 });
          s.tweens.add({ targets: hero, angle: 90, alpha: 0.8, duration: 570 });
        });
        this.after(2100, () => {
          cam.fadeOut(900, 0, 0, 0);
          this.after(480, () =>
            this.speak({
              speaker: 'Man in grey',
              portrait: Art.GreyFigureChannel,
              voice: SoundKey.GreyWarning,
              lines: ['Rowan… there’s still time to turn back.'],
              onClose: () => this.after(580, blackout),
            }),
          );
        });
      });
    };
  }

  recover(done: () => void) {
    const s = this.scene;
    const hero = this.player;
    hero.setVisible(false);
    // Use the unarmed, dressed sheet. The head rests on the left pillow.
    const sleeper = s.add.sprite(129, 116, Art.PlayerPlain, 0).setAngle(-90).setDepth(129);
    const quilt = s.add
      .image(0, 0, 'room-home')
      .setOrigin(0)
      .setCrop(138, 99, 33, 39)
      .setDepth(130);
    const rowan = s.add.sprite(240, 214, Art.NpcGuildmaster).setDepth(158).setAlpha(0);
    const elin = s.add.sprite(240, 214, Art.NpcHerbalist).setDepth(159).setAlpha(0);
    this.after(760, () => {
      rowan.setAlpha(1);
      this.walk(rowan, Art.NpcGuildmaster, 'up', 240, 115, 990, () =>
        this.walk(rowan, Art.NpcGuildmaster, 'left', 195, 115, 470),
      );
    });
    this.after(1160, () => {
      elin.setAlpha(1);
      this.walk(elin, Art.NpcHerbalist, 'up', 240, 150, 690, () =>
        this.walk(elin, Art.NpcHerbalist, 'left', 165, 150, 760),
      );
    });
    this.after(2830, () =>
      this.speak({
        speaker: 'Elin',
        portrait: Art.NpcHerbalist,
        lines: [
          'There you are. Easy now.',
          'I’ve steeped some moonleaf. Small sips, or I’ll be washing that quilt again.',
        ],
        onClose: () => this.after(200, treat),
      }),
    );
    const treat = () => {
      const herbs = s.add.image(156, 136, 'item-moonleaf').setDepth(180);
      s.tweens.add({
        targets: herbs,
        x: 129,
        y: 113,
        alpha: 0,
        duration: 650,
        onComplete: () => herbs.destroy(),
      });
      this.after(620, () => {
        hero.health.heal(hero.health.max);
        hero.mana.reset();
        playSfx(s, SoundKey.Potion, 0.65);
        shockwave(s, 126, 116, 0x91dc83, 24, 560);
      });
      this.after(1380, () =>
        this.speak({
          speaker: 'You',
          portrait: Art.PlayerPlain,
          lines: [
            { npc: 'guildmaster', text: 'How’s your head? Can you see me clearly?' },
            'Clear enough to see you’ve got mud all over my rug.',
            { npc: 'herbalist', text: 'I did tell him to take his boots off.' },
            'The road’s overrun, Rowan. I found a guild contract out there. Fifty years old.',
            'And the man at the steps… he knew your name.',
            { npc: 'guildmaster', text: 'I heard him.' },
            {
              npc: 'guildmaster',
              text: 'I used to sleep there with my back to the rock. I thought you’d be safe. I’m sorry.',
            },
          ],
          onClose: () => this.after(150, leave),
        }),
      );
    };
    const leave = () => {
      this.walk(elin, Art.NpcHerbalist, 'right', 240, 150, 740, () =>
        this.walk(elin, Art.NpcHerbalist, 'down', 240, 214, 650, () => elin.destroy()),
      );
      this.walk(rowan, Art.NpcGuildmaster, 'right', 240, 115, 480, () =>
        this.walk(rowan, Art.NpcGuildmaster, 'down', 240, 214, 990, () => rowan.destroy()),
      );
      quilt.destroy();
      s.tweens.add({
        targets: sleeper,
        angle: 0,
        x: 136,
        y: 108,
        duration: 440,
        ease: 'Sine.easeInOut',
        onComplete: () =>
          this.after(220, () =>
            this.walk(sleeper, Art.PlayerPlain, 'down', hero.x, hero.y, 550, () => {
              sleeper.destroy();
              hero.setVisible(true);
              hero.face('down');
              done();
            }),
          ),
      });
    };
  }
}

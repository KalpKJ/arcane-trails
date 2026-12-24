import { TextureKey } from '../../assets';
import { Ashling, Master, Vessel } from './actors';
import { ease, fill, Fire, glow, pivot, random, sparks, type Brush } from './pixels';
import { BLACK, BLAST, MORNING } from './timeline';
import { spell } from './magic';
import { Homecoming } from './homecoming';

export class Prologue {
  private dragon: Ashling;
  private master: Master;
  private vessel: Vessel;
  private home: Homecoming;
  private capital;
  private crowd;
  private fire = new Fire();

  constructor(get: (key: string) => CanvasImageSource) {
    this.capital = get(TextureKey.CutCapital);
    this.dragon = new Ashling(get(TextureKey.CutAshling));
    this.master = new Master(get(TextureKey.CutMaster));
    this.vessel = new Vessel(get(TextureKey.CutVessel));
    this.crowd = [
      TextureKey.NpcVillager,
      TextureKey.NpcHerbalist,
      TextureKey.NpcChildBoyRun,
      TextureKey.NpcChildGirlRun,
    ].map(get);
    this.home = new Homecoming(get);
  }

  draw(c: Brush, t: number) {
    c.save();
    c.imageSmoothingEnabled = false;
    fill(c, '#000000');
    if (t >= MORNING) this.home.draw(c, t);
    else if (t >= 5 && t < BLACK) {
      if (t < 17) this.siege(c, t);
      else if (t < 22.5) this.attempt(c, t);
      else this.judgement(c, t);
      sparks(c, t, 100, t < 17 ? -0.6 : 0.5);
      if (t < 6) fill(c, '#000000', 1 - ease(5, 6, t));
      if (t > BLAST + 0.35) {
        this.fire.draw(c, t, 0, 0, 480, 270, ease(BLAST + 0.35, 48.35, t) * 2.2, -0.6);
        fill(c, '#db0808', ease(47.6, 48.5, t));
      }
    }
    c.restore();
  }

  private skyline(c: Brush, t: number) {
    c.drawImage(this.capital, 0, 0, 480, 270, 0, 0, 480, 270);
    for (const [i, [x, y, w, h]] of [
      [310, 73, 63, 42],
      [68, 101, 54, 42],
      [212, 152, 46, 37],
      [365, 169, 68, 47],
      [133, 146, 65, 36],
      [0, 76, 40, 39],
      [263, 101, 39, 39],
    ].entries()) {
      this.fire.draw(c, t + i, x, y - h, w, h, 0.57, 0.32);
      glow(c, x + w / 2, y - 7, w, '#ff5f15', 0.25 + 0.16 * Math.sin(i + t * 5));
    }
  }

  private siege(c: Brush, t: number) {
    c.save();
    const push = ease(5, 12, t);
    pivot(c, 350, 140, 0, 1.095 - 0.095 * push);
    this.skyline(c, t);
    for (let i = 0; i < 10; i++) {
      const left = i % 4 !== 1;
      const scale = 0.87 + (i % 5) * 0.13;
      const u = (t - 5) * (99 + random(i) * 27) + i * 61;
      const x = left ? 540 - (u % 600) : (u % 600) - 60;
      const y = 238 + (i % 5) * 3;
      const kind = [0, 2, 1, 3, 0, 1, 0][i % 7];
      const stride = Math.floor(u / 10);
      const frame = kind < 2 ? [0, 1, 2, 1][stride % 4] : stride % 8;
      c.save();
      c.translate(Math.round(x), y);
      c.scale(scale, scale);
      c.fillStyle = '#270e22ab';
      c.fillRect(-15, -2, 32, 4);
      c.rotate(left ? -0.2 : 0.2);
      c.drawImage(
        this.crowd[kind],
        frame * 48,
        left ? 48 : 96,
        48,
        48,
        -24,
        -40 - (stride % 2),
        48,
        48,
      );
      c.restore();
    }
    fill(c, '#59142d', 0.17);
    if (t >= 12) {
      const flight = ease(12, 17.5, t);
      c.save();
      c.translate(530 - 486 * flight, 47 - 28 * Math.sin(flight * 4));
      c.scale(0.97 + 0.41 * flight, 0.97 + 0.41 * flight);
      c.translate(-189, -45);
      this.dragon.draw(c, t);
      c.restore();
      this.fire.draw(c, t, 0, 177, 480, 93, ease(14, 17, t) * 0.98, 0.35);
    }
    c.restore();
  }

  private attempt(c: Brush, t: number) {
    c.save();
    const focus = ease(17, 22.5, t);
    pivot(c, 195, 89, 0, 1.12 - 0.115 * focus);
    c.drawImage(this.capital, 0, 270, 480, 270, 0, 0, 480, 270);
    // His eyes squeeze shut as the spell fails.
    const blink = 1 - ease(0, 0.14, Math.abs(t - 21.68));
    if (blink > 0) {
      for (const [x, dir] of [
        [134, -1],
        [184, 1],
      ]) {
        c.save();
        c.translate(x, 54);
        c.scale(dir, 1);
        c.fillStyle = '#b95135';
        const y = 3 + blink * 10;
        c.fill(
          new Path2D('M-12 3 Q0 -3 14 11 L12 ' + (y + 1) + ' Q0 ' + (y + 2) + ' -12 ' + y + 'Z'),
        );
        c.fillStyle = '#391022';
        c.fill(
          new Path2D(
            'M-12 ' +
              y +
              ' Q0 ' +
              (y - 3) +
              ' 15 ' +
              (y + 2) +
              ' Q0 ' +
              (y + 1) +
              ' -12 ' +
              (y + 2) +
              'Z',
          ),
        );
        c.restore();
      }
    }
    const power = ease(17.5, 20.7, t) * (1 - ease(21, 22.35, t));
    const shake = Math.sin(t * 29) * 2;
    spell(c, t, 406 + shake, 61 + Math.sin(t * 4) * 4, power * (15 + shake), '#ffb625');
    glow(c, 403, 118, 100, '#ff9031', power * 0.56);
    glow(c, 185, 64, 28, '#ffae39', power * 0.44);
    c.fillStyle = '#fff2d4';
    c.fillRect(123, Math.round(84 + 44 * focus), 1, 3);
    if (power > 0.35 && blink === 0) c.fillRect(185, 62, 2, 2);
    c.restore();
  }

  private judgement(c: Brush, t: number) {
    c.save();
    const quake = ease(42, 47, t) * 2 + 3 * (ease(24.4, 24.5, t) - ease(24.5, 24.8, t));
    c.translate(Math.round(quake * Math.sin(75 * t)), Math.round(quake * Math.cos(93 * t)));
    c.save();
    pivot(c, 240, 140, 0, 1.18);
    this.skyline(c, t);
    c.restore();
    fill(c, '#240e27', 0.54);
    if (t >= 25 && t < 35.4) {
      this.master.draw(c, t);
    } else {
      const pull = ease(35.4, 37.6, t);
      const scale = 1.34 - 0.39 * pull + 0.14 * ease(39, 46, t);
      c.save();
      c.translate(218 + 71 * pull, 154 - 18 * pull);
      c.scale(scale, scale);
      c.translate(-189, -65);
      this.dragon.draw(c, t);
      c.restore();
      this.fire.draw(c, t, 0, 157, 480, 113, 0.46, 0.55);
      if (t > 36) {
        c.save();
        const size = 0.59 + 0.11 * ease(37, 46, t);
        c.translate(134, 279 + 150 * (1 - ease(36, 37.4, t)));
        c.scale(size, size);
        c.translate(-240, -270);
        this.vessel.draw(c, t, 0.76 * (1 - ease(37.8, 43.8, t)));
        c.restore();
      }
      fill(c, '#ffb656', 0.65 * (ease(BLAST, 47, t) - ease(47, 47.42, t)));
    }
    c.restore();
  }
}

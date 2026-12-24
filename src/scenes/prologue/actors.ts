import { rider, spell, staff } from './magic';
import { BLAST } from './timeline';
import { ease, glow, pivot, random, surface, type Brush } from './pixels';

// Joint outlines in the source paintings' 480 × 270 coordinates. Keep the
// paintings intact so artists can retouch the colour and lighting in one place.
function part(image: CanvasImageSource, path: string) {
  const layer = surface();
  layer.clip(new Path2D(path));
  layer.drawImage(image, 0, 0);
  return layer.canvas;
}

export class Ashling {
  private left;
  private right;
  private breast;
  private skull;
  private jaw;

  constructor(image: CanvasImageSource) {
    this.left = part(
      image,
      'M0 129 Q54 100 110 97 L98 89 Q110 87 118 96 Q132 94 138 109 L126 104 Q112 151 222 169 L208 213 L164 238 L140 201 L123 221 L108 231 L87 242 L72 270 L65 206 L54 194 L23 208 L25 198 L0 214Z',
    );
    this.right = part(
      image,
      'M288 161 L344 123 Q397 39 371 28 L359 37 Q358 21 370 16 L381 0 H480 V155 L470 130 L448 128 L437 149 L429 163 L413 205 L408 169 L395 152 L378 179 L341 195 Z',
    );
    this.breast = part(
      image,
      'M109 270 L142 238 L176 221 L198 183 L210 161 L231 141 L251 111 L246 73 L303 68 L322 144 L348 110 L340 129 L365 108 L347 157 Q371 162 401 202 L445 201 L480 223 V270 Z',
    );
    this.skull = part(
      image,
      'M151 54 L155 45 L168 42 L178 36 L175 42 L207 22 L199 32 L238 12 L229 27 L275 1 L257 10 L247 24 L268 23 Q284 5 307 18 L332 13 L313 23 L286 19 L261 38 L291 35 L277 42 L309 44 L291 47 L324 63 L307 61 L330 82 L316 78 L331 111 L320 105 L326 129 L312 120 L314 134 L251 126 L254 96 L231 84 L206 81 L190 65 L167 64 L155 68 Z',
    );
    this.jaw = part(
      image,
      'M170 84 L195 64 L205 59 L245 77 L253 97 L225 78 L216 77 L197 84 L185 96 L176 105 Z',
    );
  }

  draw(c: Brush, t: number) {
    const fly = t < 17;
    const beat = t * (fly ? 4.5 : 1.9);
    const stroke = Math.sin(beat) * (fly ? 1 : 0.24);
    const gape = fly ? ease(12.5, 13.7, t) : ease(35.4, 39, t);
    const release = fly ? ease(13.7, 14.3, t) : ease(BLAST, BLAST + 0.35, t);
    c.save();
    c.translate(0, stroke * 8);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(253, 187);
      c.rotate(side * (0.32 * stroke - 0.12));
      c.scale(1.46, 0.91 + 0.23 * Math.cos(beat - 0.45));
      c.translate(-253, -187);
      c.drawImage(side === 1 ? this.right : this.left, 0, 0);
      c.restore();
    }
    c.drawImage(this.breast, 0, 0);
    // The neck winds up ahead of the exhale. The jaw hinges independently.
    pivot(
      c,
      280,
      104,
      (fly ? -0.28 + 0.18 * stroke : 0.14 * gape - 0.15 * release) + 0.03 * Math.sin(beat),
    );
    c.fillStyle = '#351636';
    c.fill(new Path2D('M249 64 L298 61 L307 138 L258 144Z'));
    c.drawImage(this.skull, 0, 0);
    c.save();
    pivot(c, 208, 62, 0.77 * (1 - gape) - 0.13 * release);
    c.drawImage(this.jaw, 0, 0);
    c.restore();
    glow(c, 189, 63, 18 + 38 * gape, '#ff520e', gape * 0.75);
    glow(c, 189, 64, 19, '#ffdd75', gape);
    glow(c, 189, 41, 6, '#ff4609', 0.65 + gape * 0.35);
    c.fillStyle = '#fff4ae';
    c.fillRect(188, 40, 4, 2);
    if (!fly) {
      rider(c, t);
      const charge = ease(36.3, BLAST, t);
      spell(c, t, 189, 65, charge * (33 + Math.sin(t * 9) * 2), '#ff4027');
    }
    if (release > 0) this.breath(c, t, release);
    c.restore();
  }

  private breath(c: Brush, t: number, release: number) {
    c.translate(191, 65);
    c.rotate(t < 17 ? -0.59 : -0.28);
    const length = release * 590;
    // Successive shells of the jet travel out from the throat.
    for (const [index, colour] of ['#ff5020', '#ff9125', '#ffe15a', '#fffbd7'].entries()) {
      c.fillStyle = colour;
      for (let i = 0; i < length; i += 2) {
        const wave = Math.sin(i * 0.11 - t * 40) + Math.sin(i * 0.37 - t * 54) * 0.4;
        const radius =
          (9 + i * (0.45 + 0.09 * wave)) * (1 - index * 0.23) * Math.min(1, (length - i) / 42);
        c.fillRect(-i, -Math.round(radius), 2, Math.ceil(radius * 2));
      }
    }
    glow(c, -46, 0, 105, '#ff7616', 0.68);
  }
}

export class Master {
  private head;
  private mantle;
  constructor(image: CanvasImageSource) {
    this.head = part(
      image,
      'M171 97 L185 73 L199 31 Q212 4 232 0 H250 Q276 10 284 36 L302 85 L312 100 L307 120 L256 161 L219 151 L175 119Z',
    );
    this.mantle = part(
      image,
      'M0 213 L78 192 L96 163 L128 143 L130 134 L173 116 L220 99 L273 101 L321 122 L355 141 L376 155 L403 198 L480 213 L480 270 H0Z',
    );
  }
  draw(c: Brush, t: number) {
    const lean = ease(25, 28, t) - ease(30, 34, t);
    c.save();
    c.translate(-14, 17 + Math.sin(t * 2) * 2);
    pivot(c, 240, 130, 0, 1.08 + 0.1 * ease(25, 35, t));
    c.drawImage(this.mantle, 0, 0);
    c.save();
    c.translate(0, 10 * lean + Math.sin(t * 4) * 2);
    pivot(c, 240, 127, 0.075 * lean - 0.06 * ease(29, 32, t));
    c.drawImage(this.head, 0, 0);
    c.restore();
    c.translate(464, 290);
    c.scale(5, 5);
    staff(c, t);
    c.restore();
  }
}

export class Vessel {
  private body;
  private head;
  private train;
  private arms;
  private hands;

  constructor(image: CanvasImageSource) {
    this.body = part(
      image,
      'M143 270 L191 206 L182 213 L183 199 L201 184 L192 99 L204 89 L205 78 L214 74 L259 72 L275 78 L274 86 L301 99 L305 129 L291 149 L317 180 L437 264 L415 261 L424 270 Z',
    );
    this.head = part(
      image,
      'M205 44 L217 30 L211 27 L233 16 L254 19 L273 41 L266 41 L274 58 L267 56 L257 76 L219 76 L212 59 L206 66 L211 46Z',
    );
    this.train = part(
      image,
      'M205 100 L241 109 L310 171 Q360 192 399 171 L428 174 L419 179 L455 187 L471 201 L443 191 L420 194 L397 189 L406 198 L375 195 L370 200 L393 211 L422 214 L448 213 L441 218 L480 235 L480 249 L466 241 L472 247 L435 241 L459 270 L275 270 L214 187 Z',
    );
    this.arms = [
      part(
        image,
        'M129 158 L154 151 L174 132 L162 142 L175 120 L182 98 L200 92 L213 110 L207 150 L193 154 L166 207 L159 200 L135 258 L134 225 L124 238 L131 174 Z',
      ),
      part(
        image,
        'M279 102 L295 92 L318 126 L310 124 L326 145 L356 156 L358 184 L319 179 L301 162 L276 147 Z',
      ),
    ];
    this.hands = [
      part(
        image,
        'M75 130 L85 139 L84 132 L101 140 L98 125 L108 130 L120 150 L145 158 L148 177 L105 160 L86 149Z',
      ),
      part(
        image,
        'M340 155 L368 149 L378 129 L386 125 L384 139 L400 130 L399 136 L410 128 L401 148 L378 159 L347 180 Z',
      ),
    ];
  }

  draw(c: Brush, t: number, power: number) {
    const rise = 1 - ease(39, 46.4, t);
    c.save();
    c.translate(0, 4 * Math.sin(t * 3));
    c.save();
    pivot(c, 240, 82, 0.12 * (1 - rise) - 0.04 * rise);
    c.drawImage(this.head, 0, 0);
    c.restore();
    c.drawImage(this.body, 0, 0);
    for (const [i, side] of [-1, 1].entries()) {
      c.save();
      pivot(c, 240 + side * 47, 107, side * (0.49 * (1 - rise) - 0.08 * rise));
      c.drawImage(this.arms[i], 0, 0);
      pivot(c, 240 + side * 102, 164, side * (0.65 * (1 - rise) - 0.27 * rise));
      c.drawImage(this.hands[i], 0, 0);
      this.light(c, 240 + side * 144, t, power);
      c.restore();
    }
    // Two offsets of the torn ends trail the shoulder in the updraught.
    c.save();
    pivot(c, 221, 125, 0.063 * Math.sin(t * 7) + 0.03 * Math.sin(t * 13) - 0.13 * rise);
    c.fillStyle = '#2c1421';
    c.fill(new Path2D('M276 225 L432 267 L453 297 L270 306 Z'));
    c.drawImage(this.train, 0, 0);
    c.restore();
    glow(c, 240, 67, 30 + power * 85, '#ffb544', power * 0.62);
    c.restore();
  }

  private light(c: Brush, x: number, t: number, power: number) {
    if (power <= 0) return;
    c.globalAlpha *= power;
    const y = 132 - power * 19;
    glow(c, x, y, 20 + power * 48, '#ff992d', 0.47 + power * 0.35);
    glow(c, x, y, 9 + power * 31, '#fff9bb', 0.88);
    c.fillStyle = '#fffce3';
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4 + t * 6;
      const f = (random(i) + t * 1.18) % 1;
      const radius = (1 - f) * 56 * power;
      const px = Math.round(x + Math.cos(a) * radius);
      const py = Math.round(y + Math.sin(a) * radius * 0.73);
      c.fillRect(px, py, 1 + Math.floor(f * 2), 2);
    }
  }
}

import type Phaser from 'phaser';
import type { EnemyId } from '../../data/enemies';
import { AshenHowl } from './AshenHowl';
import type { Enemy } from './Enemy';
import { MireHeart } from './MireHeart';
import { Rootling } from './Rootling';
import { Slime } from './Slime';
import { Thresher } from './Thresher';
import { Wolf } from './Wolf';

const FACTORIES: Record<EnemyId, (scene: Phaser.Scene, x: number, y: number) => Enemy> = {
  slime: (scene, x, y) => new Slime(scene, x, y),
  wolf: (scene, x, y) => new Wolf(scene, x, y),
  thresher: (scene, x, y) => new Thresher(scene, x, y),
  rootling: (scene, x, y) => new Rootling(scene, x, y),
  'mire-heart': (scene, x, y) => new MireHeart(scene, x, y),
  'ashen-howl': (scene, x, y) => new AshenHowl(scene, x, y),
};

export function isEnemyId(value: unknown): value is EnemyId {
  return typeof value === 'string' && value in FACTORIES;
}

/** Creates an enemy from the `enemyId` set on a Tiled object. */
export function createEnemy(id: EnemyId, scene: Phaser.Scene, x: number, y: number): Enemy {
  return FACTORIES[id](scene, x, y);
}

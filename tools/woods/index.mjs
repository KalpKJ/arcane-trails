import { out } from './growth.mjs';
import { floor, woodsMap } from './floor.mjs';

floor(woodsMap()).save(out + 'ground.png');

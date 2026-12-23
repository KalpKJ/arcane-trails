import { growth, out } from './growth.mjs';
import { floor, hollowMap } from './floor.mjs';

growth();
floor(hollowMap()).save(out + 'ground.png');

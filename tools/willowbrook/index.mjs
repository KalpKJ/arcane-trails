import './houses.mjs';
import './grow.mjs';
import './wildlife.mjs';
import './water.mjs';
import { glade, gladeMap, meadow, villageMap } from './meadow.mjs';
import { out } from './paint.mjs';

meadow(villageMap()).save(out + 'ground.png');
glade(gladeMap()).save(out + 'glade.png');

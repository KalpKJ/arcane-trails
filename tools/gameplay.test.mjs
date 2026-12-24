import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import { CLASSES } from '../src/data/classes';
import { EQUIP_SLOTS, ITEMS, isEquipment } from '../src/data/items';
import { NPCS, pickDialogue } from '../src/data/npcs';
import { QUESTS } from '../src/data/quests';
import { GameState } from '../src/state/GameState';
import { Inventory } from '../src/systems/Inventory';
import { parseSave } from '../src/systems/save';
import { computeStats } from '../src/systems/stats';

function reload(save) {
  const data = parseSave(JSON.parse(JSON.stringify(save)));
  assert.ok(data);
  return GameState.fromSave(data);
}

function* combinations(groups, index = 0, chosen = []) {
  if (index === groups.length) {
    yield chosen;
    return;
  }
  for (const option of groups[index]) {
    yield* combinations(groups, index + 1, option ? [...chosen, option] : chosen);
  }
}

for (const hero of Object.values(CLASSES)) {
  describe(hero.name, () => {
    const gear = Object.values(ITEMS).filter(
      (item) =>
        isEquipment(item) &&
        (!item.forClass || item.forClass === hero.id) &&
        (!item.weaponType || item.weaponType === hero.weapon),
    );
    const groups = EQUIP_SLOTS.map((slot) => [null, ...gear.filter((item) => item.slot === slot)]);
    const total = groups.reduce((n, options) => n * options.length, 1);

    it(
      'equips, totals and reloads all ' + total + ' loadouts including empty slots',
      { timeout: 30000 },
      () => {
        const save = GameState.newGame(hero.id).toSave();
        const empty = Object.fromEntries(EQUIP_SLOTS.map((slot) => [slot, null]));
        let count = 0;
        for (const items of combinations(groups)) {
          const ids = items.map((item) => item.id);
          const inv = Inventory.restore(hero, { gold: 0, bag: ids, equipped: empty });
          const expected = { ...empty };
          for (const item of items) {
            assert.ok(inv.equip(item.id).ok, item.id);
            expected[item.slot] = item.id;
          }
          const restored = reload({ ...save, ...inv.toJSON() }).inventory;
          assert.deepEqual(restored.toJSON().equipped, expected);
          assert.equal(restored.items.length, 0);
          const stats = computeStats(hero, 1, restored.equippedItems());
          const sum = (key) => items.reduce((n, item) => n + (item.bonus[key] ?? 0), 0);
          assert.deepEqual(stats, {
            maxHp: hero.maxHp + sum('maxHp'),
            maxResource: hero.resource.max + sum('maxResource'),
            attack: sum('attack'),
            defense: sum('defense'),
            critChance: Math.min(1, hero.critChance + sum('critChance')),
            moveSpeed: hero.moveSpeed * (1 + sum('moveSpeed')),
          });
          count++;
        }
        assert.equal(count, total);
      },
    );

    it('leaves incompatible items in the bag and current gear intact', () => {
      for (const item of Object.values(ITEMS)) {
        if (gear.includes(item)) continue;
        const inv = new Inventory(hero);
        inv.add(item.id);
        const before = inv.toJSON();
        assert.equal(inv.equip(item.id).ok, false, item.id);
        assert.deepEqual(inv.toJSON(), before);
      }
    });

    it('migrates each compatible legacy accessory into its own slot', () => {
      const save = GameState.newGame(hero.id).toSave();
      const { weapon, armour } = save.equipped;
      for (const item of gear.filter((item) => ['necklace', 'ring'].includes(item.slot))) {
        const migrated = reload({
          ...save,
          version: 2,
          equipped: { weapon, armour, accessory: item.id },
        });
        assert.equal(migrated.inventory.equippedIn(item.slot)?.id, item.id);
        assert.deepEqual(reload(migrated.toSave()).inventory.toJSON(), migrated.inventory.toJSON());
      }
    });

    it('signs a recruit on with this class and keeps what they had', () => {
      const recruit = reload(GameState.newRecruit().toSave());
      assert.ok(recruit.isRecruit && recruit.needsOutfit);
      recruit.dress();
      recruit.inventory.addGold(25);
      const signed = reload(recruit.enlist(hero.id).toSave());
      assert.equal(signed.isRecruit, false);
      assert.equal(signed.needsOutfit, false);
      assert.equal(signed.classDef.id, hero.id);
      assert.equal(signed.inventory.gold, recruit.inventory.gold);
      assert.deepEqual(
        signed.inventory.toJSON().equipped,
        GameState.newGame(hero.id).inventory.toJSON().equipped,
      );
    });

    it('offers each contract in order and preserves progress through a reload after every event', () => {
      let state = GameState.newGame(hero.id);
      state.dress();
      for (const [id, giver] of [
        ['slime-bounty', 'guildmaster'],
        ['missing-herbalist', 'assistant'],
        ['into-the-hollow', 'assistant'],
        ['the-ashen-glade', 'guildmaster'],
      ]) {
        const offer = pickDialogue(NPCS[giver], state.quests);
        assert.ok(
          offer.actions?.some((a) => a.type === 'startQuest' && a.quest === id),
          id,
        );
        assert.ok(state.quests.start(id));
        for (const [step, objective] of QUESTS[id].objectives.entries()) {
          for (let n = 0; n < (objective.count ?? 1); n++) {
            assert.deepEqual(state.quests.progress(id), { step, count: n, complete: false });
            assert.equal(state.quests.notify({ ...objective, have: n + 1 }).length, 1);
            state = reload(state.toSave());
          }
        }
        assert.equal(state.quests.status(id), 'complete');
        assert.equal(state.quests.start(id), false);
        assert.deepEqual(state.quests.notify(QUESTS[id].objectives.at(-1)), []);
      }
    });
  });
}

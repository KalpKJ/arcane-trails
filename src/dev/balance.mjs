import '@fontsource/alegreya/latin-700.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import './balance.css';
import { EQUIP_SLOTS, ITEMS, describeBonus } from '../data/items';
import { ENEMIES } from '../data/enemies';
import { SHOP_STOCK, POTION_PRICE } from '../data/npcs';
import { QUESTS } from '../data/quests';
import {
  heroes,
  levels,
  thresholds,
  build,
  options,
  starting,
  simulate,
  danger,
  route,
} from './balanceModel.mjs';

const $ = (id) => document.getElementById(id);
const report = $('report');
const fmt = (n) => Number(n.toFixed(1)).toLocaleString('en-US');
const signed = (n) => (n > 0 ? '+' : '') + fmt(n);
const bosses = [ENEMIES['mire-heart'], ENEMIES['ashen-howl']];
const regions = [
  ['Whispering Woods', ENEMIES.slime],
  ['Whispering Woods', ENEMIES.wolf],
  ['Whisperroot Hollow', ENEMIES.slime],
  ['Whisperroot Hollow', bosses[0]],
  ['Ashen Glade', ENEMIES.wolf],
  ['Ashen Glade', bosses[1]],
];
const stock = [
  { name: 'Health potion', price: POTION_PRICE },
  ...SHOP_STOCK.map(({ id, price }) => ({ name: ITEMS[id].name, price })),
];
const option = (id, label, selected) =>
  `<option value="${id}" ${selected ? 'selected' : ''}>${label}</option>`;
const portrait = (file, size, columns, rows) =>
  `<i aria-hidden="true" style="width:${size}px;height:${size}px;background-image:url('./assets/sprites/${file}.png');background-size:${columns * 100}% ${rows * 100}%"></i>`;
const face = (hero) => portrait('player-' + hero.id, 64, 3, 4);
const bar = (value, max, color) =>
  `<div class="track"><div class="${color}" style="width:${(100 * value) / Math.max(1, max)}%"></div></div>`;
const panel = (title, hint, content) =>
  `<section><h2>${title}</h2><p>${hint}</p>${content}</section>`;
const table = (columns, rows) =>
  `<div class="scroll"><table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

let page = 'combat';
let kits, purchases, completed, results;
function reset() {
  kits = heroes.map(starting);
  purchases = stock.map(() => 0);
  completed = Object.keys(QUESTS).length;
  $('level').innerHTML = levels.map((n) => option(n, 'Level ' + n, n === 5)).join('');
  $('accuracy').innerHTML = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10]
    .map((n) => option(n, n + '%', n === 80))
    .join('');
  $('interval').innerHTML = [1, 2, 3, 4, 5, 6, 8, 10]
    .map((n) => option(n, n === 1 ? '1 second' : n + ' seconds', n === 4))
    .join('');
  $('rotation').value = 'mixed';
  render();
}

function calculate() {
  const level = Number($('level').value);
  const scenario = {
    accuracy: Number($('accuracy').value),
    special: $('rotation').value === 'mixed',
  };
  const interval = Number($('interval').value);
  const units = heroes.map((hero, i) => {
    const unit = build(hero, level, kits[i]);
    const base = build(hero, level, starting(hero));
    const run = simulate(unit, scenario);
    const fights = bosses.map((enemy) => {
      const fight = simulate(unit, scenario, enemy.maxHp);
      const lost = Math.floor(fight.seconds / interval) * danger(unit, enemy).hit;
      return { ...fight, lost, hp: unit.stats.maxHp - lost };
    });
    return { ...unit, base, run, fights, gain: run.dps - simulate(base, scenario).dps };
  });
  const stages = route(completed);
  const { rewards, drops } = stages.at(-1);
  const spent = purchases.reduce((sum, n, i) => sum + stock[i].price * n, 0);
  return { units, level, scenario, interval, stages, rewards, drops, spent };
}

function chart(units) {
  const max = Math.ceil(Math.max(...units.map((u) => u.run.damage)) / 100) * 100;
  const y = (n) => 200 - (180 * n) / max;
  const ticks = [0, 1, 2, 3, 4].map((n) => {
    const v = (max * n) / 4;
    return `<path d="M48 ${y(v)}H648" stroke="#37414a"/><text x="39" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  });
  const times = [0, 5, 10, 15, 20, 25, 30].map(
    (n) => `<text x="${48 + n * 20}" y="225" text-anchor="middle">${n}s</text>`,
  );
  const series = units.map(({ hero, run }) => {
    const path = run.points.map(([t, d]) => `H${48 + t * 20}V${y(d)}`).join('');
    return `<path class="${hero.id}" d="M48 200${path}H648" fill="none" stroke-width="2.5" stroke="currentColor" stroke-dasharray="${hero.id === 'hunter' ? 'none' : '7 3'}"/>`;
  });
  return `<svg role="img" aria-label="Expected cumulative damage, Hunter solid and Arcanist dashed" viewBox="0 0 675 235">${[...ticks, ...times, ...series].join('')}</svg>
  <div class="legend">${units.map(({ hero, run }, i) => `<span class="${hero.id}">${i ? '┄' : '━'} ${hero.name} · ${fmt(run.damage)}</span>`).join('')}</div>`;
}

function combat({ units, scenario }) {
  const maxTime = Math.max(...units.flatMap((u) => u.fights.map((f) => f.seconds)));
  const times = bosses
    .map(
      (
        enemy,
        i,
      ) => `<div class="boss"><strong>${enemy.name}</strong><small>${enemy.maxHp} HP</small></div>
  ${units.map((u) => `<div class="row ${u.hero.id}">${u.hero.name} ${bar(u.fights[i].seconds, maxTime, u.hero.id)}<b>${fmt(u.fights[i].seconds)}s</b></div>`).join('')}`,
    )
    .join('');
  const rows = regions.map(([region, enemy]) => [
    region,
    enemy.name,
    enemy.maxHp,
    ...units.map((u) => {
      const d = danger(u, enemy);
      return `${fmt(simulate(u, scenario, enemy.maxHp).seconds)}s · ${d.hit} HP · ${d.lethal} hits`;
    }),
  ]);
  const pools = units.flatMap((u) =>
    u.fights.map((f, i) => [
      bosses[i].name,
      `<b class="${u.hero.id}">${u.hero.name}</b>`,
      f.lost,
      f.hp <= 0 ? '<b class="bad">Lethal</b>' : f.hp + ' / ' + u.stats.maxHp,
      f.casts,
      fmt(f.spent) + ' ' + u.hero.resource.name,
      fmt(f.remaining) + ' / ' + u.stats.maxResource,
    ]),
  );
  return (
    `<div class="split">${panel('Damage over time', 'Cumulative damage · 30 seconds', chart(units))}${panel('Boss duration', 'Estimated seconds to defeat · shorter is faster', times)}</div>` +
    panel(
      'Enemy difficulty by region',
      'Each class shows time to defeat · HP lost per contact · contacts until death.',
      table(['Region', 'Enemy', 'HP', 'Hunter', 'Arcanist'], rows),
    ) +
    panel(
      'Health & resources',
      'Contact hits only. Lethal means the hero would need healing or fewer hits to survive.',
      table(['Encounter', 'Class', 'HP cost', 'HP left', 'Casts', 'Spent', 'Pool left'], pools),
    )
  );
}

function equipment({ units }) {
  return (
    '<div class="pair">' +
    units
      .map(({ hero, stats, base, gain }, i) => {
        const controls = EQUIP_SLOTS.map((slot) => {
          const choices = options(hero, slot).map((item) =>
            option(item.id, item.name, kits[i][slot] === item.id),
          );
          const item = ITEMS[kits[i][slot]];
          return `<label>${slot}<select id="kit-${i}-${slot}">${option('', 'Empty', !item)}${choices.join('')}</select><small>${item ? describeBonus(item.bonus, 'mana/focus').join(' · ') || 'No bonus' : '—'}</small></label>`;
        });
        const rows = Object.entries({
          attack: 'Attack',
          defense: 'Defence',
          maxHp: 'Health',
          maxResource: hero.resource.name,
          critChance: 'Critical %',
          moveSpeed: 'Speed',
        }).map(([k, name]) => {
          const scale = k === 'critChance' ? 100 : 1;
          return [
            name,
            fmt(base.stats[k] * scale),
            fmt(stats[k] * scale),
            signed((stats[k] - base.stats[k]) * scale),
          ];
        });
        return panel(
          hero.name + ' loadout',
          signed(gain) + ' DPS vs starting gear at this level',
          `<div class="kit">${controls.join('')}</div>` +
            table(['Stat', 'Starter', 'Current', 'Change'], rows),
        );
      })
      .join('') +
    '</div>'
  );
}

function economy({ stages, rewards, drops, spent }) {
  const xp = stages.at(-1).xp;
  const income = rewards + drops;
  const progress = thresholds
    .map(
      (n, i) =>
        `<div class="row">Level ${i + 1}${bar(n, thresholds.at(-1), n <= xp ? 'gold' : 'muted')}<b>${n}</b></div>`,
    )
    .join('');
  const budget = stock.map(({ name, price }, i) => [
    name,
    price,
    `<select id="buy-${i}" aria-label="${name} quantity">${Array.from({ length: i ? 6 : 31 }, (_, n) => option(n, n, purchases[i] === n)).join('')}</select>`,
    price * purchases[i],
  ]);
  return (
    `<label>Contracts completed <select id="quests">${Object.values(QUESTS)
      .map((q, i) => option(i + 1, i + 1 + ' · ' + q.name, i + 1 === completed))
      .join('')}</select></label>` +
    panel(
      'Campaign milestones',
      'Cumulative rewards and required kills from level 1. This route is independent of the combat level.',
      table(
        ['Through contract', 'Total XP', 'Level', 'Quest gold', 'Mean drops', 'Income'],
        stages.map((s) => [s.name, s.xp, s.level, s.rewards, s.drops, s.rewards + s.drops]),
      ),
    ) +
    `<div class="pair">${panel('XP thresholds', xp + ' XP earned · gold bars mark reached levels', progress)}
    ${panel('Tobin’s shop', `${income} gold earned − ${spent} spent`, `<h3 class="${income < spent ? 'bad' : 'gold'}">${income - spent} gold balance</h3>` + table(['Purchase', 'Price', 'Qty', 'Cost'], budget))}</div>`
  );
}

function render() {
  results = calculate();
  const { units } = results;
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.page === page)));
  $('settings').hidden = page === 'economy';
  const cards = units
    .map(
      ({ hero, run, basic, ability, gain }) =>
        `<section class="card ${hero.id}">${face(hero)}<div><strong>${hero.name}</strong><h3>${fmt(run.dps)} <small>DPS</small></h3></div><div class="detail">Basic hit <b>${fmt(basic)}</b><br>${hero.ability.name} <b>${fmt(ability)}</b><br>${signed(gain)} DPS vs starter</div></section>`,
    )
    .join('');
  report.innerHTML =
    page === 'economy'
      ? economy(results)
      : `<div class="pair">${cards}</div>` +
        (page === 'combat' ? combat(results) : equipment(results));
}

report.addEventListener('change', ({ target }) => {
  const [field, i, slot] = target.id.split('-');
  if (field === 'kit') kits[i][slot] = target.value;
  if (field === 'buy') purchases[i] = Number(target.value);
  if (field === 'quests') completed = Number(target.value);
  render();
  $(target.id).focus({ preventScroll: true });
});
$('settings').onchange = render;
$('reset').onclick = reset;
document.querySelectorAll('nav button').forEach(
  (button) =>
    (button.onclick = () => {
      page = button.dataset.page;
      render();
    }),
);
$('export').onclick = () => {
  const { units, level, scenario, interval, stages, spent, rewards, drops } = results;
  const rows = [
    ['Section', 'Subject', 'Metric', 'Value'],
    ['Settings', 'Combat', 'Level', level],
    ['Settings', 'Combat', 'Accuracy %', scenario.accuracy],
    ['Settings', 'Combat', 'Rotation', $('rotation').value],
    ['Settings', 'Combat', 'Contact interval s', interval],
  ];
  function add(section, name, metrics) {
    for (const [key, v] of Object.entries(metrics))
      rows.push([section, name, key, typeof v === 'number' ? Number(v.toFixed(3)) : v]);
  }
  units.forEach((u, i) => {
    const name = u.hero.name;
    add('Damage', name, {
      basic: u.basic,
      ability: u.ability,
      dps: u.run.dps,
      starterDelta: u.gain,
      ...u.stats,
    });
    add(
      'Equipment',
      name,
      Object.fromEntries(EQUIP_SLOTS.map((slot) => [slot, kits[i][slot] || 'empty'])),
    );
    for (const [region, enemy] of regions)
      add(region, name + ' / ' + enemy.name, {
        seconds: simulate(u, scenario, enemy.maxHp).seconds,
        ...danger(u, enemy),
      });
    u.fights.forEach((f, j) =>
      add(bosses[j].name, name, {
        seconds: f.seconds,
        healthCost: f.lost,
        resourceSpent: f.spent,
        resourceLeft: f.remaining,
        casts: f.casts,
      }),
    );
  });
  for (const s of stages)
    add('Campaign', s.name, { xp: s.xp, level: s.level, rewards: s.rewards, drops: s.drops });
  stock.forEach((item, i) =>
    add('Shop', item.name, { quantity: purchases[i], cost: item.price * purchases[i] }),
  );
  add('Gold', 'Total', { income: rewards + drops, spent, balance: rewards + drops - spent });
  const csv = rows
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'arcane-balance.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
reset();

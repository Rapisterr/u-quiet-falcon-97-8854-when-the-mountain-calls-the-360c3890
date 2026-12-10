// data.js — the static facts of When the Mountain Calls: region names,
// gear, creatures and quests. No logic lives here, only tables the other
// modules read, so a new region or creature is one row in this file.
export const REGION_NAMES = [
  'Trailhead Meadow', // 1 — where every run starts and must end
  'Pinewood Steps', // 2
  'Cold Spring Hollow', // 3
  'The Chasm', // 4
  'Storm Shelf', // 5
  'Frozen Heights', // 6
  'Deep Hollow', // 7
  'Sunken Shrine', // 8
  'The Beast\u2019s Den', // 9
];

// One theme letter per region; world.js scatters that terrain.
export const REGION_THEMES = ['meadow', 'pine', 'spring', 'chasm', 'storm', 'frozen', 'deep', 'shrine', 'den'];

export const GEAR = {
  rope: {
    id: 'rope',
    name: 'Climbing Rope',
    glyph: '=',
    line: 'Cross the Chasm bridge safely; descend to caches.',
  },
  lantern: {
    id: 'lantern',
    name: 'Storm Lantern',
    glyph: 'o',
    line: 'Lights the Deep Hollow; dazzles creatures in a fight.',
  },
  cloak: {
    id: 'cloak',
    name: 'Wool Cloak',
    glyph: 'C',
    line: 'Endures the Frozen Heights; +sneak in every encounter.',
  },
  rations: {
    id: 'rations',
    name: 'Trail Rations',
    glyph: '%',
    line: 'Eat to heal 4 HP; offer to a creature to distract it.',
  },
  charm: {
    id: 'charm',
    name: 'Warding Charm',
    glyph: '&',
    line: 'Breaks the curse at the Sunken Shrine.',
  },
  horn: {
    id: 'horn',
    name: 'Hunting Horn',
    glyph: '!',
    line: 'Sound it in the Den to drive the Beast out.',
  },
};

export const CREATURES = {
  goat: {
    id: 'goat',
    name: 'Mountain Goat',
    glyph: 'g',
    hp: 4,
    damage: [1, 2],
    sneak: 0.75,
    line: 'Skittish. It would rather run than fight.',
  },
  leopard: {
    id: 'leopard',
    name: 'Snow Leopard',
    glyph: 'l',
    hp: 7,
    damage: [2, 4],
    sneak: 0.45,
    line: 'Fast and hungry. It notices movement, not stillness.',
  },
  bandit: {
    id: 'bandit',
    name: 'Pass Bandit',
    glyph: 'b',
    hp: 8,
    damage: [2, 4],
    sneak: 0.55,
    line: 'Armed and talkative. He takes tolls, not lives — usually.',
  },
  troll: {
    id: 'troll',
    name: 'Rock Troll',
    glyph: 't',
    hp: 12,
    damage: [3, 5],
    sneak: 0.35,
    line: 'Slow, huge, and very hard to sneak past.',
  },
  beast: {
    id: 'beast',
    name: 'The Beast of the Pass',
    glyph: 'B',
    hp: 16,
    damage: [3, 6],
    sneak: 0.25,
    line: 'The thing the whole pass is afraid of.',
  },
};

export const QUESTS = {
  relic: {
    id: 'relic',
    title: 'Recover the Relic',
    target: 'The Sunken Bell',
    targetGlyph: '$',
    brief: 'Bring the Sunken Bell back to the Trailhead.',
    clue: (regionName, regionNo) =>
      `TRUE CLUE — "The bell sleeps where the cold spring sings." That is ${regionName} (Region ${regionNo}).`,
  },
  curse: {
    id: 'curse',
    title: 'Break the Curse',
    target: 'The Cursed Shrine',
    targetGlyph: '?',
    brief: 'Break the curse at the Sunken Shrine with the Warding Charm, then return.',
    clue: (regionName, regionNo) =>
      `TRUE CLUE — "The grey stones weep where the old shrine drowned." That is ${regionName} (Region ${regionNo}).`,
  },
  beast: {
    id: 'beast',
    title: 'Drive Out the Beast',
    target: 'The Beast of the Pass',
    targetGlyph: 'B',
    brief: 'Drive the Beast from its den — by blade or by horn — then return.',
    clue: (regionName, regionNo) =>
      `TRUE CLUE — "The beast nests where the wind never reaches." That is ${regionName} (Region ${regionNo}).`,
  },
};

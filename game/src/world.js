// world.js — the seeded mountain pass: nine connected regions, the quest
// target, the gear, the creatures, and the pass changing on the way back.
// One job: build the map from a seed and answer questions about it.
import { makeRng } from './rng.js';
import { REGION_NAMES, REGION_THEMES, CREATURES, GEAR } from './data.js';

export const MAP_W = 76;
export const MAP_H = 29;
const REGION_W = 24;
const REGION_H = 9;
const GAP_X = 2;
const GAP_Y = 1;

export function regionRect(i) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { x0: col * (REGION_W + GAP_X), y0: row * (REGION_H + GAP_Y), w: REGION_W, h: REGION_H };
}

export function regionAt(x, y) {
  for (let i = 0; i < 9; i++) {
    const r = regionRect(i);
    if (x >= r.x0 && x < r.x0 + r.w && y >= r.y0 && y < r.y0 + r.h) return i;
  }
  return -1; // in a corridor between regions
}

export function regionName(i) {
  return `${REGION_NAMES[i]} (Region ${i + 1})`;
}

const WALKABLE = new Set(['.', ',', '%', '=', '+', '~']);

export function isWalkable(world, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
  return WALKABLE.has(world.tiles[y][x]);
}

function carveCorridor(tiles, x0, y0, x1, y1) {
  // An L-shaped pass between two region centres; returns its tiles.
  const path = [];
  let x = x0;
  let y = y0;
  const stepX = x1 > x0 ? 1 : -1;
  while (x !== x1) {
    tiles[y][x] = '.';
    path.push([x, y]);
    x += stepX;
  }
  const stepY = y1 > y0 ? 1 : -1;
  while (y !== y1) {
    tiles[y][x] = '.';
    path.push([x, y]);
    y += stepY;
  }
  tiles[y][x] = '.';
  path.push([x, y]);
  return path;
}

function scatter(rng, tiles, rect, theme) {
  // Theme dressing inside one region: trees, rocks, snow, water, bones.
  const put = (ch, n) => {
    for (let k = 0; k < n; k++) {
      const x = rect.x0 + 1 + rng.int(0, rect.w - 3);
      const y = rect.y0 + 1 + rng.int(0, rect.h - 3);
      if (tiles[y][x] === '.') tiles[y][x] = ch;
    }
  };
  if (theme === 'pine') put('T', 9);
  if (theme === 'spring') put('~', 7);
  if (theme === 'frozen') put('%', 10);
  if (theme === 'den') put(',', 8);
  if (theme === 'storm') put('^', 4);
  put('#', 5); // a few boulders everywhere
  if (theme === 'chasm') {
    // A void band across the middle, crossed only by one stone bridge.
    const midY = rect.y0 + Math.floor(rect.h / 2);
    const bridgeX = rect.x0 + 2 + rng.int(0, rect.w - 5);
    for (let x = rect.x0 + 1; x < rect.x0 + rect.w - 1; x++) {
      if (x === bridgeX || x === bridgeX + 1) tiles[midY][x] = '=';
      else tiles[midY][x] = ' ';
    }
    tiles[midY][bridgeX] = '=';
  }
}

export function generatePass(seedText, questId) {
  const rng = makeRng(seedText);
  const tiles = Array.from({ length: MAP_H }, () => Array(MAP_W).fill('#'));

  // Carve the nine regions.
  const centres = [];
  for (let i = 0; i < 9; i++) {
    const r = regionRect(i);
    for (let y = r.y0; y < r.y0 + r.h; y++) {
      for (let x = r.x0; x < r.x0 + r.w; x++) tiles[y][x] = '.';
    }
    scatter(rng, tiles, r, REGION_THEMES[i]);
    centres.push([r.x0 + Math.floor(r.w / 2), r.y0 + Math.floor(r.h / 2)]);
  }

  // Connect the regions: a shuffled spanning tree plus one loop edge,
  // so every region is reachable and one shortcut exists.
  const pairs = [];
  for (let i = 0; i < 9; i++) {
    if (i % 3 < 2) pairs.push([i, i + 1]);
    if (i < 6) pairs.push([i, i + 3]);
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const parent = Array.from({ length: 9 }, (_, i) => i);
  const find = (a) => (parent[a] === a ? a : (parent[a] = find(parent[a])));
  const edges = [];
  let loopEdge = null;
  for (const [a, b] of pairs) {
    const tilesPath = carveCorridor(tiles, centres[a][0], centres[a][1], centres[b][0], centres[b][1]);
    if (find(a) !== find(b)) {
      parent[find(a)] = find(b);
      edges.push({ a, b, tiles: tilesPath, loop: false });
    } else if (!loopEdge) {
      loopEdge = { a, b, tiles: tilesPath, loop: true };
      edges.push(loopEdge);
    }
  }

  const freeTileIn = (region) => {
    const r = regionRect(region);
    for (let tries = 0; tries < 200; tries++) {
      const x = r.x0 + 1 + rng.int(0, r.w - 3);
      const y = r.y0 + 1 + rng.int(0, r.h - 3);
      if (tiles[y][x] === '.') return [x, y];
    }
    return [r.x0 + 2, r.y0 + 2];
  };

  // The quest target: relic in a named hollow, curse at the shrine (8),
  // beast in its den (9). The clue always names this region truthfully.
  let targetRegion;
  if (questId === 'curse') targetRegion = 7;
  else if (questId === 'beast') targetRegion = 8;
  else targetRegion = rng.pick([2, 6, 7]);
  const [tx, ty] = freeTileIn(targetRegion);
  const target = { x: tx, y: ty, region: targetRegion };

  // Gear: placed so each gate can be opened before it is needed.
  const gearSpots = [
    { gear: 'rope', regions: [1, 4] },
    { gear: 'lantern', regions: [2, 4] },
    { gear: 'cloak', regions: [2, 4] },
    { gear: 'rations', regions: [1, 2] },
  ];
  if (questId === 'curse') gearSpots.push({ gear: 'charm', regions: [2, 6] });
  if (questId === 'beast') gearSpots.push({ gear: 'horn', regions: [4, 5] });
  const items = gearSpots.map(({ gear, regions }) => {
    const [x, y] = freeTileIn(rng.pick(regions));
    return { x, y, kind: 'gear', gear, taken: false };
  });

  // Creatures: one in most regions, never at the trailhead.
  const creatureKinds = ['goat', 'goat', 'leopard', 'leopard', 'bandit', 'bandit', 'troll'];
  const creatures = [];
  for (let region = 1; region < 9; region++) {
    if (region === targetRegion && questId !== 'beast') continue;
    const [x, y] = freeTileIn(region);
    const kind = region === 8 && questId === 'beast' ? 'beast' : rng.pick(creatureKinds);
    creatures.push({ x, y, kind, hp: CREATURES[kind].hp, alive: true });
  }

  const start = centres[0];
  return {
    seed: seedText,
    tiles,
    edges,
    loopEdge,
    target,
    targetRegion,
    items,
    creatures,
    start: { x: start[0], y: start[1] },
    storm: false,
    changed: false,
    rng,
  };
}

export function changePass(world) {
  // The return journey: the pass is not the pass you left. The loop
  // corridor collapses into rubble, a new cut opens elsewhere, the storm
  // moves in and the mountain wakes — three new creatures stir.
  const rng = world.rng;
  const loop = world.loopEdge;
  if (loop) {
    for (const [x, y] of loop.tiles) world.tiles[y][x] = 'X';
  }
  // A new shortcut between two regions that were never directly joined.
  const joined = new Set(world.edges.map((e) => `${Math.min(e.a, e.b)}-${Math.max(e.a, e.b)}`));
  const candidates = [];
  for (let i = 0; i < 9; i++) {
    if (i % 3 < 2 && !joined.has(`${i}-${i + 1}`)) candidates.push([i, i + 1]);
    if (i < 6 && !joined.has(`${i}-${i + 3}`)) candidates.push([i, i + 3]);
  }
  if (candidates.length > 0) {
    const [a, b] = rng.pick(candidates);
    const ra = regionRect(a);
    const rb = regionRect(b);
    const ax = ra.x0 + Math.floor(ra.w / 2);
    const ay = ra.y0 + Math.floor(ra.h / 2);
    const bx = rb.x0 + Math.floor(rb.w / 2);
    const by = rb.y0 + Math.floor(rb.h / 2);
    const path = carveCorridor(world.tiles, ax, ay, bx, by);
    world.edges.push({ a, b, tiles: path, loop: false, fresh: true });
  }
  // The mountain wakes: three new creatures near the middle regions.
  const kinds = ['leopard', 'bandit', 'troll'];
  for (let k = 0; k < 3; k++) {
    const region = rng.pick([3, 4, 5]);
    const r = regionRect(region);
    let placed = false;
    for (let tries = 0; tries < 60 && !placed; tries++) {
      const x = r.x0 + 1 + rng.int(0, r.w - 3);
      const y = r.y0 + 1 + rng.int(0, r.h - 3);
      if (world.tiles[y][x] === '.') {
        const kind = kinds[k];
        world.creatures.push({ x, y, kind, hp: CREATURES[kind].hp, alive: true, woken: true });
        placed = true;
      }
    }
  }
  world.storm = true;
  world.changed = true;
}

export function viewRadius(world, player) {
  const region = regionAt(player.x, player.y);
  if (world.storm) return 6;
  if (region === 6 && !player.gear.lantern) return 3; // the lightless Deep Hollow
  return 10;
}

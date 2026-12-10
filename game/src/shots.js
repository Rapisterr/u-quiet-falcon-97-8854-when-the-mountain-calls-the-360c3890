// shots.js — deterministic staging for the four screenshots. One job:
// drive the real game, through its own actions, into the state each
// screenshot shows — then the render is the game's own code, unedited.
import { isWalkable } from './world.js';
import { choose } from './encounter.js';

function neighbours(game, x, y) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || ny >= game.world.tiles.length || nx >= game.world.tiles[0].length) continue;
    out.push([nx, ny]);
  }
  return out;
}

function blockedForWalk(game, x, y, target) {
  if (!isWalkable(game.world, x, y)) return true;
  if (x === target[0] && y === target[1]) return false;
  if (game.world.creatures.some((c) => c.alive && !c.calm && !c.tied && c.x === x && c.y === y)) return true;
  return false;
}

function findPath(game, tx, ty) {
  // Breadth-first search over walkable tiles, around creatures.
  const start = [game.player.x, game.player.y];
  const seen = new Map([[`${start[0]},${start[1]}`, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const path = [];
      let cur = `${x},${y}`;
      while (cur) {
        const [cx, cy] = cur.split(',').map(Number);
        path.unshift([cx, cy]);
        cur = seen.get(cur);
      }
      return path.slice(1);
    }
    for (const [nx, ny] of neighbours(game, x, y)) {
      const key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      if (blockedForWalk(game, nx, ny, [tx, ty])) continue;
      seen.set(key, `${x},${y}`);
      queue.push([nx, ny]);
    }
  }
  return null;
}

function resolveEncounter(game) {
  // Staging must not stall on a chance meeting: sneak first, gear if it
  // fits, fight if it comes to that — all through the real choices.
  let guard = 0;
  while (game.mode === 'encounter' && guard < 12) {
    guard++;
    const p = game.player;
    const c = game.encounter.creature;
    if (c.kind === 'beast' && p.gear.horn) choose(game, 'u');
    else if (p.gear.rations > 0 && c.kind !== 'troll') choose(game, 'u');
    else if (p.gear.lantern && c.kind !== 'beast') choose(game, 'u');
    else choose(game, 's');
    if (game.mode === 'encounter') choose(game, 'f');
    if (game.mode === 'dead' || game.mode === 'won') return false;
  }
  return game.mode === 'play';
}

function walkTo(game, tx, ty) {
  // Walk the real path, one real turn at a time, re-planning after slips.
  for (let step = 0; step < 400; step++) {
    if (game.mode === 'dead' || game.mode === 'won') return false;
    if (game.mode === 'encounter' && !resolveEncounter(game)) return false;
    if (game.player.x === tx && game.player.y === ty) return true;
    const path = findPath(game, tx, ty);
    if (!path || path.length === 0) return game.player.x === tx && game.player.y === ty;
    const [nx, ny] = path[0];
    const before = [game.player.x, game.player.y];
    game.tryMove(nx - before[0], ny - before[1]);
    if (game.mode === 'encounter') continue;
    // A slip on the bridge or a blocked step leaves us standing: re-plan.
    void before;
  }
  return game.player.x === tx && game.player.y === ty;
}

function nearestItem(game) {
  let best = null;
  let bestDist = Infinity;
  for (const item of game.world.items) {
    if (item.taken) continue;
    const d = Math.abs(item.x - game.player.x) + Math.abs(item.y - game.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

function nearestCreature(game) {
  let best = null;
  let bestDist = Infinity;
  for (const c of game.world.creatures) {
    if (!c.alive || c.calm || c.tied || c.kind === 'beast') continue;
    const d = Math.abs(c.x - game.player.x) + Math.abs(c.y - game.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

function nearestRubble(game) {
  let best = null;
  let bestDist = Infinity;
  for (let y = 0; y < game.world.tiles.length; y++) {
    for (let x = 0; x < game.world.tiles[y].length; x++) {
      if (game.world.tiles[y][x] !== 'X') continue;
      const d = Math.abs(x - game.player.x) + Math.abs(y - game.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = [x, y];
      }
    }
  }
  return best;
}

function takeTwoGear(game) {
  // The cover shows a geared-up adventurer: fetch two pieces of gear
  // the honest way, walking there and taking them.
  for (let n = 0; n < 2; n++) {
    const item = nearestItem(game);
    if (!item) return;
    if (!walkTo(game, item.x, item.y)) return;
    game.takeHere();
    if (game.mode !== 'play') return;
  }
}

function stageCover(game) {
  game.mode = 'play';
  takeTwoGear(game);
  // A vantage in the middle of the pass, quest still ahead.
  const cx = 38;
  const cy = 14;
  walkTo(game, cx, cy);
  game.log.push('The trail climbs. Somewhere ahead: the quest. Behind: home.');
}

function stageEncounter(game) {
  stageCover(game);
  if (game.mode !== 'play') return;
  // Walk up to the nearest creature and step into it: the choice opens.
  const c = nearestCreature(game);
  if (!c) return;
  for (const [ax, ay] of neighbours(game, c.x, c.y)) {
    if (walkTo(game, ax, ay)) {
      game.tryMove(c.x - game.player.x, c.y - game.player.y);
      return;
    }
  }
}

function stageReturn(game) {
  stageCover(game);
  if (game.mode !== 'play') return;
  // Finish the quest the real way, then turn for home: the pass changes.
  const t = game.world.target;
  if (!walkTo(game, t.x, t.y)) return;
  game.useHere();
  if (game.mode !== 'play') return;
  // Walk to where the change is visible: beside the collapsed trail.
  const rubble = nearestRubble(game);
  if (rubble) {
    for (const [ax, ay] of neighbours(game, rubble[0], rubble[1])) {
      if (game.world.tiles[ay] && game.world.tiles[ay][ax] === '.') {
        walkTo(game, ax, ay);
        break;
      }
    }
  }
  game.log.push('The way back is not the way out. The pass has changed.');
}

function stageEnd(game) {
  stageReturn(game);
  if (game.mode !== 'play') return;
  // Walk home to the Trailhead (Region 1): the run reports its outcome.
  const start = game.world.start;
  walkTo(game, start.x, start.y);
}

export function stageShot(game, name) {
  if (name === 'cover') stageCover(game);
  else if (name === 'encounter') stageEncounter(game);
  else if (name === 'return') stageReturn(game);
  else if (name === 'end') stageEnd(game);
}

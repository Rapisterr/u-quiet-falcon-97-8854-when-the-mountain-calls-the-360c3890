// encounter.js — ordinary encounters, the game's first-place measure.
// Bumping into a creature does not start a brawl: it opens a choice.
// Fight, sneak, use gear or retreat — each with a different, stated cost,
// and each changing how the encounter ends. One job: that choice.
import { CREATURES } from './data.js';
import { gearOptionFor } from './gear.js';

export function openEncounter(game, creature) {
  game.mode = 'encounter';
  game.encounter = { creature, exchanges: 0 };
  const def = CREATURES[creature.kind];
  game.log.push(`A ${def.name} blocks the trail. ${def.line}`);
  game.log.push('Choose: [F]ight  [S]neak  [U]se gear  [R]etreat — each costs something.');
}

export function encounterOptions(game) {
  const { creature } = game.encounter;
  const def = CREATURES[creature.kind];
  const p = game.player;
  const options = [];
  options.push({
    key: 'f',
    label: 'Fight',
    cost: `you strike for 2-4, it answers for ${def.damage[0]}-${def.damage[1]} — a round each press`,
  });
  const sneakChance = Math.min(0.95, def.sneak + (p.gear.cloak ? 0.2 : 0) + (game.world.storm ? 0.1 : 0));
  options.push({
    key: 's',
    label: 'Sneak past',
    cost: `2 turns, ${Math.round(sneakChance * 100)}% unseen${p.gear.cloak ? ' (cloak helps)' : ''} — caught, it hits you once`,
  });
  const gear = gearOptionFor(p, creature);
  if (gear) options.push({ key: 'u', label: gear.label, cost: gear.cost });
  else options.push({ key: 'u', label: 'Use gear', cost: 'nothing in your pack fits this creature' });
  options.push({
    key: 'r',
    label: 'Retreat',
    cost: '3 turns, two steps back — and it may follow you',
  });
  return options;
}

function endEncounter(game, note) {
  game.mode = 'play';
  game.encounter = null;
  if (note) game.log.push(note);
}

function damage(rng, [lo, hi]) {
  return lo + Math.floor(rng.next() * (hi - lo + 1));
}

export function choose(game, key) {
  const { creature } = game.encounter;
  const def = CREATURES[creature.kind];
  const p = game.player;
  const rng = game.world.rng;

  if (key === 'f') {
    // One exchange per press: a fight is a decision repeated, not one roll.
    const dealt = damage(rng, [2, 4]);
    creature.hp -= dealt;
    game.encounter.exchanges++;
    p.turns++;
    let line = `You strike the ${def.name} for ${dealt}.`;
    if (creature.hp <= 0) {
      creature.alive = false;
      p.kills++;
      line += ` It falls. The trail is yours.`;
      game.log.push(line);
      endEncounter(game);
      return;
    }
    const taken = damage(rng, def.damage);
    p.hp -= taken;
    line += ` It answers for ${taken} (you: ${Math.max(p.hp, 0)}/${p.maxHp} HP).`;
    game.log.push(line);
    if (p.hp <= 0) {
      game.die(`Slain by a ${def.name} in the open.`);
      return;
    }
    return;
  }

  if (key === 's') {
    const chance = Math.min(0.95, def.sneak + (p.gear.cloak ? 0.2 : 0) + (game.world.storm ? 0.1 : 0));
    p.turns += 2;
    if (rng.chance(chance)) {
      creature.calm = true;
      stepAside(game, creature);
      game.log.push(`You slip past the ${def.name} unseen (2 turns). It never knew you were there.`);
      endEncounter(game);
    } else {
      const taken = damage(rng, def.damage);
      p.hp -= taken;
      game.log.push(`The ${def.name} spots you mid-step and lashes out (-${taken} HP, ${Math.max(p.hp, 0)}/${p.maxHp} left).`);
      if (p.hp <= 0) game.die(`Caught sneaking past a ${def.name}.`);
    }
    return;
  }

  if (key === 'u') {
    const gear = gearOptionFor(p, creature);
    if (!gear) {
      game.log.push('Nothing in your pack fits this creature. Choose again — the choice is still yours.');
      return;
    }
    if (gear.needs === 'rations') {
      p.gear.rations--;
      creature.calm = true;
      stepAside(game, creature);
      game.log.push('You set down Trail Rations. The creature eats, watches you pass, and does not follow.');
      endEncounter(game);
      return;
    }
    if (gear.needs === 'lantern') {
      creature.calm = true;
      stepAside(game, creature);
      game.log.push('You raise the Storm Lantern full in its eyes. Dazzled, it backs off the trail.');
      endEncounter(game);
      return;
    }
    if (gear.needs === 'rope') {
      creature.calm = true;
      creature.tied = true;
      p.gear.rope = false;
      game.log.push('You snare the troll with the Climbing Rope and walk past. The rope stays behind.');
      endEncounter(game);
      return;
    }
    if (gear.needs === 'horn') {
      creature.alive = false;
      p.gear.horn = false;
      game.log.push('The Hunting Horn rolls down the pass. The Beast turns, and runs, and does not come back.');
      game.completeQuest('The Beast has fled its den.');
      endEncounter(game);
      return;
    }
    return;
  }

  if (key === 'r') {
    p.turns += 3;
    const dx = Math.sign(p.x - creature.x);
    const dy = Math.sign(p.y - creature.y);
    stepBack(game, dx, dy);
    stepBack(game, dx, dy);
    if (rng.chance(0.5)) {
      const cx = Math.sign(p.x - creature.x);
      const cy = Math.sign(p.y - creature.y);
      moveCreatureToward(game, creature, cx, cy);
      game.log.push(`You retreat two steps (3 turns) — and the ${def.name} follows.`);
    } else {
      game.log.push(`You retreat two steps (3 turns). The ${def.name} lets you go.`);
    }
    endEncounter(game);
    return;
  }
}

function stepAside(game, creature) {
  // A bypassed creature steps off the trail so the player can pass.
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
  for (const [dx, dy] of dirs) {
    const nx = creature.x + dx;
    const ny = creature.y + dy;
    if (game.world.tiles[ny] && game.world.tiles[ny][nx] === '.' && !(nx === game.player.x && ny === game.player.y)) {
      creature.x = nx;
      creature.y = ny;
      return;
    }
  }
}

function stepBack(game, dx, dy) {
  const nx = game.player.x + dx;
  const ny = game.player.y + dy;
  const w = game.world;
  if (nx >= 0 && ny >= 0 && nx < w.tiles[0].length && ny < w.tiles.length && w.tiles[ny][nx] === '.') {
    game.player.x = nx;
    game.player.y = ny;
  } else if (dx !== 0) {
    // No room sideways: try the other axis.
    const my = game.player.y + dy;
    if (my >= 0 && my < w.tiles.length && w.tiles[my][game.player.x] === '.') game.player.y = my;
  }
}

function moveCreatureToward(game, creature, dx, dy) {
  const nx = creature.x + dx;
  const ny = creature.y + dy;
  if (game.world.tiles[ny] && game.world.tiles[ny][nx] === '.') {
    creature.x = nx;
    creature.y = ny;
  }
}

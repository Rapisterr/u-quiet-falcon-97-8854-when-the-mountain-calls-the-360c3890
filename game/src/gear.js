// gear.js — what the gear in the pass does, and how it gates danger.
// One job: the rules that make carrying the right gear a decision.
import { GEAR } from './data.js';
import { regionAt } from './world.js';

export function emptyGear() {
  return { rope: false, lantern: false, cloak: false, rations: 0, charm: false, horn: false };
}

export function gearList(player) {
  // The gear the player carries, in pack order, with its one-line use.
  return Object.values(GEAR)
    .filter((g) => (g.id === 'rations' ? player.gear.rations > 0 : player.gear[g.id]))
    .map((g) => (g.id === 'rations' ? `${g.name} x${player.gear.rations}` : g.name));
}

export function gearLines(player) {
  return Object.values(GEAR)
    .filter((g) => (g.id === 'rations' ? player.gear.rations > 0 : player.gear[g.id]))
    .map((g) => `${g.glyph} ${g.name} — ${g.line}`);
}

// The cost of standing somewhere unprepared, charged once per turn.
export function hazardCost(world, player) {
  const region = regionAt(player.x, player.y);
  const costs = [];
  if (region === 5 && !player.gear.cloak) {
    // The Frozen Heights bite the uncloaked: 1 HP a turn.
    costs.push({ hp: 1, why: 'The cold of the Frozen Heights bites you (-1 HP). No Wool Cloak.' });
  }
  if (region === 6 && !player.gear.lantern) {
    // The lightless Deep Hollow: stumbling costs blood, one turn in three.
    if (player.turns % 3 === 0) costs.push({ hp: 1, why: 'You stumble in the dark of the Deep Hollow (-1 HP). No Storm Lantern.' });
  }
  return costs;
}

// Crossing the Chasm bridge without a rope: a real risk, not a wall.
export function bridgeCrossing(world, player, rng) {
  if (player.gear.rope) return { slipped: false, why: 'Rope secured — you cross the Chasm bridge safely.' };
  if (rng.chance(0.4)) return { slipped: true, hp: 2, why: 'You slip on the Chasm bridge with no rope (-2 HP) and stagger back.' };
  return { slipped: false, why: 'You inch across the Chasm bridge, knuckles white, no rope.' };
}

// What a piece of gear does in an encounter, per creature.
export function gearOptionFor(player, creature) {
  if (player.gear.lantern && creature.kind !== 'beast') {
    return { key: 'u', label: 'Raise the Storm Lantern', cost: 'dazzles it: it loses its next attack', needs: 'lantern' };
  }
  if (player.gear.rations > 0 && creature.kind !== 'troll') {
    return { key: 'u', label: 'Offer Trail Rations', cost: 'uses 1 Rations: it eats and lets you pass', needs: 'rations' };
  }
  if (player.gear.horn && creature.kind === 'beast') {
    return { key: 'u', label: 'Sound the Hunting Horn', cost: 'drives the Beast from its den — the quest, done', needs: 'horn' };
  }
  if (player.gear.rope && creature.kind === 'troll') {
    return { key: 'u', label: 'Snare it with the Climbing Rope', cost: 'uses the rope: the troll is tied up, you walk past', needs: 'rope' };
  }
  return null;
}

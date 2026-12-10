// input.js — the keyboard: one turn per keypress, and the encounter's
// four keys. One job: turn key presses into game actions, by mode.
import { choose } from './encounter.js';

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export function handleKey(game, key) {
  if (game.mode === 'title') {
    game.mode = 'play';
    game.log.push('You step onto the trail. The mountain is waiting.');
    return;
  }
  if (game.mode === 'dead' || game.mode === 'won') {
    if (key === 'r' || key === 'R') game.restart();
    return;
  }
  if (game.mode === 'encounter') {
    const k = key.toLowerCase();
    if (['f', 's', 'u', 'r'].includes(k)) choose(game, k);
    return;
  }
  if (game.mode !== 'play') return;

  const move = MOVES[key];
  if (move) {
    game.tryMove(move[0], move[1]);
    return;
  }
  const k = key.toLowerCase();
  if (k === 'g') game.takeHere();
  else if (k === 'e') game.useHere();
  else if (k === 'x') game.eatRations();
  else if (k === '.') game.waitTurn();
  else if (k === '?') {
    game.log.push('Move: arrows / WASD / HJKL (one turn each). G take gear. E use the relic, shrine or beast. X eat rations. . wait.');
    game.log.push('Finish the quest, then walk home to the Trailhead (Region 1). Death ends the run.');
  }
}

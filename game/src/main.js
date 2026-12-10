// main.js — the run itself: one adventurer, one seed, one quest, and the
// turn loop that moves the mountain. One job: the game state and its rules.
import { generatePass, isWalkable, regionAt, changePass } from './world.js';
import { questForSeed, makeQuest } from './quest.js';
import { openEncounter } from './encounter.js';
import { hazardCost, bridgeCrossing } from './gear.js';
import { render } from './render.js';
import { handleKey } from './input.js';
import { stageShot } from './shots.js';
import { GEAR } from './data.js';

export function newGame(seedText) {
  const questId = questForSeed(seedText);
  const world = generatePass(seedText, questId);
  const quest = makeQuest(questId, world.targetRegion);
  const game = {
    seed: seedText,
    questId,
    quest,
    world,
    player: {
      x: world.start.x,
      y: world.start.y,
      hp: 20,
      maxHp: 20,
      turns: 0,
      gear: { rope: false, lantern: false, cloak: false, rations: 0, charm: false, horn: false },
      gearFound: 0,
      kills: 0,
      visited: new Set([0]),
    },
    mode: 'title',
    encounter: null,
    outcome: null,
    log: [
      `Seed ${seedText} — the pass is set. Quest: ${quest.title}.`,
      quest.clue,
      'One adventurer (@), nine regions, one way home.',
    ],

    restart() {
      // A fresh mountain: a new seed from the clock, a new quest.
      const nextSeed = `MOUNTAIN-${Date.now() % 100000}`;
      location.search = `?seed=${encodeURIComponent(nextSeed)}`;
    },

    die(cause) {
      game.mode = 'dead';
      game.outcome = {
        result: 'dead',
        report: `${cause} The mountain keeps the rest. ${game.quest.done ? game.quest.doneLine : 'The quest went unfinished.'}`,
      };
      game.log.push(`You died. ${cause}`);
    },

    win() {
      game.mode = 'won';
      game.outcome = {
        result: 'won',
        report: `${game.quest.doneLine} You walked home to the Trailhead with the pass behind you. The mountain lets you go — this time.`,
      };
      game.log.push('You made it home. The run is won.');
    },

    completeQuest(line) {
      game.quest.done = true;
      game.log.push(line);
      game.log.push('THE PASS HAS CHANGED — rockfall buries the old trail (X), a new cut opens, the storm moves in, and the mountain wakes.');
      changePass(game.world);
    },

    endTurn() {
      // Hazards, then the creatures' own step, then the win check.
      const p = game.player;
      for (const cost of hazardCost(game.world, p)) {
        p.hp -= cost.hp;
        game.log.push(cost.why);
      }
      if (p.hp <= 0) {
        game.die('The pass itself wore you down.');
        return;
      }
      wanderCreatures(game);
      if (game.mode !== 'play') return;
      const region = regionAt(p.x, p.y);
      if (region >= 0) p.visited.add(region);
      if (game.quest.done && region === 0) game.win();
    },

    tryMove(dx, dy) {
      const p = game.player;
      const nx = p.x + dx;
      const ny = p.y + dy;
      const w = game.world;
      if (nx < 0 || ny < 0 || nx >= w.tiles[0].length || ny >= w.tiles.length) return;
      const creature = w.creatures.find((c) => c.alive && c.x === nx && c.y === ny && !c.calm && !c.tied);
      if (creature) {
        openEncounter(game, creature);
        draw();
        return;
      }
      const tile = w.tiles[ny][nx];
      if (tile === 'X') {
        game.log.push('Rubble blocks the old trail — the pass changed. Find the new cut.');
        return;
      }
      if (!isWalkable(w, nx, ny)) return;
      if (tile === '=') {
        const cross = bridgeCrossing(w, p, w.rng);
        game.log.push(cross.why);
        if (cross.slipped) {
          p.hp -= cross.hp;
          p.turns++;
          if (p.hp <= 0) game.die('You slipped from the Chasm bridge.');
          draw();
          return;
        }
      }
      p.x = nx;
      p.y = ny;
      p.turns++;
      game.endTurn();
      draw();
    },

    takeHere() {
      const p = game.player;
      const item = game.world.items.find((i) => !i.taken && i.x === p.x && i.y === p.y);
      if (!item) {
        game.log.push('Nothing to take here.');
        draw();
        return;
      }
      item.taken = true;
      const g = GEAR[item.gear];
      if (item.gear === 'rations') p.gear.rations++;
      else p.gear[item.gear] = true;
      p.gearFound++;
      p.turns++;
      game.log.push(`You take the ${g.name}. ${g.line}`);
      game.endTurn();
      draw();
    },

    useHere() {
      const p = game.player;
      const w = game.world;
      const onTarget = p.x === w.target.x && p.y === w.target.y;
      if (!onTarget) {
        game.log.push('Nothing to use here. The quest lies elsewhere — follow the clue.');
        draw();
        return;
      }
      if (game.quest.done) {
        game.log.push('Already done. Now walk home to the Trailhead (Region 1).');
        draw();
        return;
      }
      if (game.questId === 'relic') {
        p.turns++;
        game.log.push('You lift the Sunken Bell from the cold spring. It is heavier than it looks.');
        game.completeQuest('The Sunken Bell is in your pack.');
      } else if (game.questId === 'curse') {
        if (!p.gear.charm) {
          game.log.push('The grey stones weep. The curse holds — you need the Warding Charm.');
          draw();
          return;
        }
        p.gear.charm = false;
        p.turns++;
        game.log.push('You raise the Warding Charm. The grey stones stop weeping; the curse breaks.');
        game.completeQuest('The curse is broken at the shrine.');
      } else {
        game.log.push('The Beast is here — but it must be faced, not touched. Step into it to choose how.');
      }
      draw();
    },

    eatRations() {
      const p = game.player;
      if (p.gear.rations <= 0) {
        game.log.push('No Trail Rations in your pack.');
        draw();
        return;
      }
      if (p.hp >= p.maxHp) {
        game.log.push('You are already hale. Save the rations.');
        draw();
        return;
      }
      p.gear.rations--;
      p.hp = Math.min(p.maxHp, p.hp + 4);
      p.turns++;
      game.log.push(`You eat Trail Rations (+4 HP, now ${p.hp}/${p.maxHp}).`);
      game.endTurn();
      draw();
    },

    waitTurn() {
      game.player.turns++;
      game.log.push('You wait, listen, and let the mountain move.');
      game.endTurn();
      draw();
    },
  };
  return game;
}

function wanderCreatures(game) {
  // Each creature takes one step — toward you if it smells you, else astray.
  const w = game.world;
  const p = game.player;
  for (const c of w.creatures) {
    if (!c.alive || c.calm || c.tied || c.kind === 'beast') continue;
    const dist = Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y));
    if (dist > 7) continue;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const [dx, dy] = dirs[Math.floor(w.rng.next() * dirs.length)];
    const nx = c.x + dx;
    const ny = c.y + dy;
    if (nx < 0 || ny < 0 || nx >= w.tiles[0].length || ny >= w.tiles.length) continue;
    if (w.tiles[ny][nx] !== '.') continue;
    if (nx === p.x && ny === p.y) {
      openEncounter(game, c);
      return;
    }
    if (w.creatures.some((o) => o !== c && o.alive && o.x === nx && o.y === ny)) continue;
    c.x = nx;
    c.y = ny;
  }
}

// ---- boot: one fixed seed unless the URL names another -------------------
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'MOUNTAIN-7';
const game = newGame(seed);
const screen = document.getElementById('screen');

export function draw() {
  screen.innerHTML = render(game);
  document.title = `When the Mountain Calls — seed ${game.seed}`;
}

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  handleKey(game, event.key);
  draw();
});

draw();

// A staged shot (?shot=cover|encounter|return|end) drives the real game
// into that state through its own actions, then raises the flag the
// screenshot tool waits on. The render is the game's own code, unedited.
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot, draw);
  draw();
  window.__shotReady = true;
} else {
  window.__shotReady = true;
}

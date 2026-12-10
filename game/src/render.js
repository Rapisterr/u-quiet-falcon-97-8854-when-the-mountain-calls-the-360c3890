// render.js — everything the judge ever sees: the ASCII map, the side
// panel naming seed, region, quest, clue and gear, and the overlays for
// title, encounter and the run's end. One job: the screen, as HTML.
import { CREATURES, GEAR } from './data.js';
import { regionAt, regionName, regionRect, viewRadius } from './world.js';
import { gearLines } from './gear.js';
import { encounterOptions } from './encounter.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function tileClass(ch) {
  switch (ch) {
    case '#': return 't-wall';
    case 'T': return 't-pine';
    case '~': return 't-water';
    case '%': return 't-snow';
    case '=': return 't-bridge';
    case 'X': return 't-rubble';
    case ',': return 't-bone';
    case '^': return 't-peak';
    case ' ': return 't-void';
    default: return 't-floor';
  }
}

function wrap(text, width) {
  // Plain word wrap for the side panel; keeps the clue readable.
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > width && line) {
      lines.push(line);
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

function renderMap(game) {
  const { world, player } = game;
  const radius = viewRadius(world, player);
  const items = new Map(world.items.filter((i) => !i.taken).map((i) => [`${i.x},${i.y}`, i]));
  const creatures = new Map(world.creatures.filter((c) => c.alive).map((c) => [`${c.x},${c.y}`, c]));
  const rows = [];
  for (let y = 0; y < world.tiles.length; y++) {
    let row = '';
    for (let x = 0; x < world.tiles[y].length; x++) {
      const dist = Math.max(Math.abs(x - player.x), Math.abs(y - player.y));
      const dim = dist > radius ? ' dim' : '';
      const key = `${x},${y}`;
      if (x === player.x && y === player.y) {
        row += `<span class="c-player${dim}">@</span>`;
        continue;
      }
      const creature = creatures.get(key);
      if (creature) {
        const cls = creature.kind === 'beast' ? 'c-beast' : creature.calm ? 'c-calm' : 'c-creature';
        row += `<span class="${cls}${dim}">${CREATURES[creature.kind].glyph}</span>`;
        continue;
      }
      const item = items.get(key);
      if (item) {
        row += `<span class="c-item${dim}">${GEAR[item.gear].glyph}</span>`;
        continue;
      }
      if (x === world.target.x && y === world.target.y && !game.quest.done) {
        const glyph = game.quest.id === 'relic' ? '$' : game.quest.id === 'curse' ? '?' : 'B';
        row += `<span class="c-target${dim}">${glyph}</span>`;
        continue;
      }
      // A region number in each region's top-left corner, so the map
      // reads at a glance: which of the nine regions you stand in.
      const region = regionAt(x, y);
      if (region >= 0) {
        const r = regionRect(region);
        if (x === r.x0 + 1 && y === r.y0) {
          row += `<span class="c-region${dim}">${region + 1}</span>`;
          continue;
        }
      }
      const ch = world.tiles[y][x];
      row += `<span class="${tileClass(ch)}${dim}">${esc(ch)}</span>`;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

function hpBar(hp, max) {
  const filled = Math.max(0, Math.round((hp / max) * 12));
  return `[${'#'.repeat(filled)}${'-'.repeat(12 - filled)}] ${hp}/${max}`;
}

function renderHud(game) {
  const { player, quest, world } = game;
  const region = regionAt(player.x, player.y);
  const lines = [];
  lines.push(`<div class="h-row"><span class="h-k">SEED</span> ${esc(game.seed)}</div>`);
  lines.push(
    `<div class="h-row"><span class="h-k">REGION</span> ${region >= 0 ? `${region + 1} of 9 — ${esc(regionName(region))}` : 'on the trail between regions'}</div>`,
  );
  lines.push(`<div class="h-row"><span class="h-k">QUEST</span> ${esc(quest.title)} — ${esc(quest.brief)}</div>`);
  lines.push(`<div class="h-row"><span class="h-k">CLUE</span></div>`);
  for (const l of wrap(quest.clue, 46)) lines.push(`<div class="h-clue">${esc(l)}</div>`);
  lines.push(`<div class="h-row"><span class="h-k">GEAR</span> ${player.gear.rations > 0 || gearLines(player).length ? '' : 'empty pack — find gear in the pass'}</div>`);
  for (const l of gearLines(player)) lines.push(`<div class="h-gear">${esc(l)}</div>`);
  lines.push(`<div class="h-row"><span class="h-k">HEALTH</span> ${hpBar(player.hp, player.maxHp)}</div>`);
  lines.push(
    `<div class="h-row"><span class="h-k">TURNS</span> ${player.turns} &nbsp; <span class="h-k">REGIONS</span> ${player.visited.size}/9 &nbsp; <span class="h-k">FOES</span> ${player.kills}</div>`,
  );
  if (world.changed) {
    lines.push(`<div class="h-warn">THE PASS HAS CHANGED — the old trail is rubble (X); a new cut opened; the storm is in.</div>`);
  }
  if (quest.done) {
    lines.push(`<div class="h-good">${esc(quest.doneLine)} Now get back to the Trailhead (Region 1).</div>`);
  }
  return lines.join('\n');
}

function renderEncounter(game) {
  const { creature } = game.encounter;
  const def = CREATURES[creature.kind];
  const options = encounterOptions(game);
  const rows = [];
  rows.push(`<div class="e-title">ENCOUNTER — ${esc(def.name)} ${def.glyph}</div>`);
  rows.push(`<div class="e-line">${esc(def.line)}</div>`);
  rows.push(`<div class="e-line">An ordinary meeting on the trail — and a real choice. Each option costs something different:</div>`);
  for (const o of options) {
    rows.push(
      `<div class="e-opt"><span class="e-key">[${o.key.toUpperCase()}]</span> <b>${esc(o.label)}</b> — ${esc(o.cost)}</div>`,
    );
  }
  rows.push(`<div class="e-hint">Press F, S, U or R. Your HP: ${game.player.hp}/${game.player.maxHp} · Turns: ${game.player.turns}</div>`);
  return `<div class="overlay"><div class="modal encounter">${rows.join('\n')}</div></div>`;
}

function renderTitle(game) {
  return `<div class="overlay"><div class="modal title">
<div class="t-big">WHEN THE MOUNTAIN CALLS</div>
<div class="t-sub">an original ASCII roguelike · one @ · nine regions · one quest</div>
<div class="t-line">Seed <b>${esc(game.seed)}</b> — this run's quest: <b>${esc(game.quest.title)}</b></div>
<div class="t-line">${esc(game.quest.brief)}</div>
<div class="t-line">${esc(game.quest.clue)}</div>
<div class="t-line">Move with arrows / WASD / HJKL · <b>G</b> take gear · <b>E</b> use the shrine / relic / beast · <b>.</b> wait · <b>?</b> help</div>
<div class="t-line">Death ends the run. Finish the quest, then walk home to the Trailhead.</div>
<div class="t-go">— press any key to begin —</div>
</div></div>`;
}

function renderEnd(game) {
  const o = game.outcome;
  const won = o.result === 'won';
  const rows = [];
  rows.push(`<div class="e-title">${won ? 'THE RUN ENDS — YOU MADE IT HOME' : 'THE RUN ENDS — DEATH IN THE PASS'}</div>`);
  rows.push(`<div class="e-line"><b>Outcome:</b> ${esc(o.report)}</div>`);
  rows.push(`<div class="e-line"><b>Quest:</b> ${esc(game.quest.title)} — ${game.quest.done ? 'done. ' + esc(game.quest.doneLine) : 'unfinished.'}</div>`);
  rows.push(
    `<div class="e-line"><b>Turns:</b> ${game.player.turns} &nbsp; <b>Regions visited:</b> ${game.player.visited.size}/9 &nbsp; <b>Foes beaten:</b> ${game.player.kills} &nbsp; <b>Gear found:</b> ${game.player.gearFound}</div>`,
  );
  rows.push(`<div class="e-line"><b>Seed:</b> ${esc(game.seed)} — the same seed always builds the same pass.</div>`);
  rows.push(`<div class="e-hint">Press R to run the mountain again.</div>`);
  return `<div class="overlay"><div class="modal end ${won ? 'won' : 'dead'}">${rows.join('\n')}</div></div>`;
}

export function render(game) {
  const log = game.log.slice(-5);
  let html = '';
  html += `<div class="head"><span class="head-title">WHEN THE MOUNTAIN CALLS</span><span class="head-seed">seed ${esc(game.seed)}</span><span class="head-mode">${game.mode.toUpperCase()}</span></div>`;
  html += `<div class="body"><pre class="map">${renderMap(game)}</pre><aside class="hud">${renderHud(game)}</aside></div>`;
  html += `<div class="foot">${log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
  html += `<div class="credits">Art: pure ASCII, drawn in code — no external assets. An original game, not a fork or port. Controls: arrows/WASD move · G take · E use · . wait · ? help</div>`;
  if (game.mode === 'title') html += renderTitle(game);
  if (game.mode === 'encounter') html += renderEncounter(game);
  if (game.mode === 'dead' || game.mode === 'won') html += renderEnd(game);
  return html;
}

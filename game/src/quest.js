// quest.js — the seed's one quest: which of relic, curse or beast this
// run must settle, the true clue that points to it, and the objective's
// state. One job: the run's purpose, from seed to outcome.
import { QUESTS, REGION_NAMES } from './data.js';

const QUEST_IDS = ['relic', 'curse', 'beast'];

export function questForSeed(seedText) {
  // The seed picks exactly one quest, evenly and deterministically.
  let h = 0x811c9dc5;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return QUEST_IDS[(h >>> 0) % QUEST_IDS.length];
}

export function makeQuest(questId, targetRegion) {
  const def = QUESTS[questId];
  return {
    id: questId,
    title: def.title,
    target: def.target,
    brief: def.brief,
    clue: def.clue(REGION_NAMES[targetRegion], targetRegion + 1),
    targetRegion,
    done: false,
    // What completing it means, in the player's own words for the end screen.
    doneLine:
      questId === 'relic'
        ? 'The Sunken Bell is in your pack.'
        : questId === 'curse'
          ? 'The curse is broken at the shrine.'
          : 'The Beast has fled its den.',
  };
}

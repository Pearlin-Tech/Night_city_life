import { RANKS, STORIES } from "./stories";

export type StoryState = { found: number[]; done: boolean; best: boolean; choice: number };
export type Shot = { id: number; data: string; where: string };
export type Progress = {
  stories: StoryState[];
  xp: number;
  shards: number;
  trust: number;
  fireflies: number[];
  finale: boolean;
  shots: Shot[];
};

const KEY = "night-city-life:v1";

export function freshProgress(): Progress {
  return {
    stories: STORIES.map(() => ({ found: [], done: false, best: false, choice: -1 })),
    xp: 0,
    shards: 2,
    trust: 0,
    fireflies: [],
    finale: false,
    shots: [],
  };
}

export function loadProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Progress | null;
    if (saved?.stories?.length === STORIES.length) return { ...freshProgress(), ...saved };
  } catch {
    // Corrupt or blocked storage: start a new night.
  }
  return freshProgress();
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage full or private mode: progress simply lasts for this visit.
  }
}

export const sealCount = (p: Progress) => p.stories.filter((s) => s.done).length;

export function rankOf(p: Progress) {
  const seals = sealCount(p);
  return [...RANKS].reverse().find((r) => seals >= r.seals)!;
}

export const levelOf = (xp: number) => ({ level: Math.floor(xp / 100) + 1, into: xp % 100 });

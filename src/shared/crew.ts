// Gone Dark — who is on today's boat. Pure and deterministic, shared by server and client.
// No imports on purpose: node:test loads this file directly (type stripping, no bundler).
// Every crew is fictional. Boats are always fishing or leisure craft, and every story ends
// with everyone safe: the game is about finding people, never about losing them.

export type Crew = {
  /** Boat name, e.g. "Kittiwake". */
  boat: string;
  /** What kind of boat, e.g. "fishing boat". */
  kind: string;
  /** People on board (2 to 5). */
  aboard: number;
  /** First name of the skipper, who made the last radio call. */
  skipper: string;
  /** A dog is on board too. */
  dog: boolean;
  /** The last radio call, in the skipper's words. */
  lastCall: string;
};

const BOATS = [
  'Kittiwake',
  'Rosa María',
  'Northern Light',
  'Sea Lark',
  'Marisol',
  'Two Brothers',
  'Aurora',
  'Blue Heron',
  'Esperanza',
  'Morning Star',
  'Halcyon',
  'Little Auk',
  'Saoirse',
  'Grey Tern',
  'Brave Bess',
  'Amalia',
  'Solveig',
  'Pelican',
  'Lucky Seven',
  'Mareta',
  'Wren',
  'Islander',
  'Corrie Ann',
  'Fair Isle',
] as const;

const KINDS = [
  'fishing boat',
  'fishing boat',
  'sailing yacht',
  'lobster boat',
  'family motor cruiser',
  'old wooden ketch',
] as const;

const SKIPPERS = [
  'Ana',
  'Callum',
  'Ingrid',
  'Tomás',
  'Mei',
  'Rory',
  'Leilani',
  'Jonas',
  'Amara',
  'Pedro',
  'Siobhan',
  'Kenji',
  'Nadia',
  'Elias',
  'Rosa',
  'Finn',
] as const;

const CALLS = [
  'Lights are out and the radio is going. Engine is fine. {n} aboard, all well.',
  'Electrics just died. We are under way, {n} aboard, nobody hurt.',
  'Lost all lights. Holding a steady course, {n} aboard. Keep listening for us.',
  'Battery is gone, radio fading. Engine running, {n} aboard and calm.',
] as const;

// FNV-1a and mulberry32, the same as the engine, kept local so this file needs no imports.
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const rng = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = <T>(list: readonly T[], rand: () => number): T =>
  list[Math.floor(rand() * list.length)]!;

/** Today's boat. The boat name walks the list so it does not repeat for 24 days in a row. */
export const crewForDay = (regionId: string, day: number): Crew => {
  const rand = rng(hash(`crew:${regionId}:${day}`));
  const boat = BOATS[(((day - 1) % BOATS.length) + BOATS.length) % BOATS.length]!;
  const kind = pick(KINDS, rand);
  const aboard = 2 + Math.floor(rand() * 4);
  const skipper = pick(SKIPPERS, rand);
  const dog = rand() < 0.3;
  const lastCall = pick(CALLS, rand).replace('{n}', String(aboard));
  return { boat, kind, aboard, skipper, dog, lastCall };
};

/** "3 aboard", or "3 aboard and a dog". */
export const aboardText = (c: Crew): string =>
  `${c.aboard} aboard${c.dog ? ' and a dog' : ''}`;

/** The line shown when the player finds the boat. */
export const rescueText = (c: Crew): string =>
  `The ${c.boat} is safe. ${c.skipper} and the crew${c.dog ? ', dog included,' : ''} are heading home.`;

/** The line shown when the buoys run out: someone else gets there, and nobody is lost. */
export const dawnText = (c: Crew): string =>
  `A lifeboat reached the ${c.boat} at first light. All ${c.aboard} safe${c.dog ? ', and the dog' : ''}.`;

/** 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, 112th... */
export const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const unit = n % 10;
  return `${n}${unit === 1 ? 'st' : unit === 2 ? 'nd' : unit === 3 ? 'rd' : 'th'}`;
};

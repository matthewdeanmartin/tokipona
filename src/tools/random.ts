/** Returns a number from 0 up to but not including 1, like Math.random. */
export type Rng = () => number;

export const pickFrom = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;

/** The same numbers every time, for the examples that are made while the site is built (mulberry32). */
export function seeded(seed: number): Rng {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

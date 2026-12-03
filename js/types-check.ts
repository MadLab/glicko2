// Checks that the types match how the library is used. Run: npx -p typescript tsc --noEmit --strict js/types-check.ts
import { Player, rate, expectedScore, type Game } from "./glicko2.js";

const me = new Player(1500, 200);
const games: Game[] = [
  { opponent: new Player(1400, 30), score: 1 },
  { opponent: { rating: 1550, rd: 100 }, score: 0, weight: 0.5 },
];
const after: Player = rate(me, games, { tau: 0.5 });
const chance: number = expectedScore(after, new Player(1700, 300));
console.log(after.rating, after.rd, after.volatility, chance);

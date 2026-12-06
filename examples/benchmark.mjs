import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { Player, rate } from "@madlab/glicko2";

const player = new Player(1500, 200);
const games = [
  { opponent: new Player(1400, 30), score: 1 },
  { opponent: new Player(1550, 100), score: 0 },
  { opponent: new Player(1700, 300), score: 0 },
];

const result = rate(player, games);
assert.equal(result.rating.toFixed(2), "1464.05");
assert.equal(result.rd.toFixed(2), "151.52");
assert.equal(result.volatility.toFixed(6), "0.059996");

for (let i = 0; i < 10_000; i++) rate(player, games);
const updates = 100_000;
let checksum = 0;
const start = performance.now();
for (let i = 0; i < updates; i++) checksum += rate(player, games).rating;
const elapsed = (performance.now() - start) / 1_000;

console.log(`Node ${process.version} ${process.arch}: ${Math.round(updates / elapsed)} updates/s`);
console.log(`Result: ${result.rating.toFixed(2)} / ${result.rd.toFixed(2)} / ${result.volatility.toFixed(6)}`);
console.log(`Mean rating: ${(checksum / updates).toFixed(6)}`);

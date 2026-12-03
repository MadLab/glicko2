// Checks the JavaScript version against Glickman's example and tests/cases.txt. Run: node js/test.mjs
import { readFileSync } from "node:fs";
import { Player, rate } from "./glicko2.js";

const q0 = rate(new Player(1500, 200, 0.06), [
  {opponent: new Player(1400, 30), score: 1}, {opponent: new Player(1550, 100), score: 0}, {opponent: new Player(1700, 300), score: 0}]);
if (Math.abs(q0.rating - 1464.06) > 0.01 || Math.abs(q0.rd - 151.52) > 0.01 || Math.abs(q0.volatility - 0.05999) > 0.00001) throw new Error("paper example failed");

const cases = []; let cur;
for (const raw of readFileSync(new URL("../tests/cases.txt", import.meta.url), "utf8").split("\n")) {
  const line = raw.trim(); if (!line || line.startsWith("#")) continue;
  const i = line.indexOf(" "), key = i < 0 ? line : line.slice(0, i), rest = i < 0 ? "" : line.slice(i + 1), n = rest.split(" ").map(Number);
  if (key === "case") cur = {name: rest, games: []};
  else if (key === "player") cur.player = new Player(n[0], n[1], n[2]);
  else if (key === "tau") cur.tau = n[0];
  else if (key === "max_rd") cur.maxRd = n[0];
  else if (key === "game") cur.games.push({opponent: new Player(n[0], n[1]), score: n[2], weight: n[3]});
  else if (key === "expect") cur.expect = n;
  else if (key === "end") cases.push(cur);
}
let bad = 0;
for (const c of cases) {
  const q = rate(c.player, c.games, {tau: c.tau, maxRd: c.maxRd}), [r, d, s] = c.expect;
  if (Math.abs(q.rating - r) > 1e-6 || Math.abs(q.rd - d) > 1e-6 || Math.abs(q.volatility - s) > 1e-9) { bad++; console.log(`FAIL ${c.name}:`, q, c.expect); }
}
console.log(`javascript: ${cases.length - bad} of ${cases.length} cases pass`);
process.exit(bad ? 1 : 0);

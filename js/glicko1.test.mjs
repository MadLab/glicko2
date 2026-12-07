import assert from "node:assert/strict";
import { test } from "node:test";
import { Player, expectedScore, idle, rate } from "@madlab/glicko2/glicko1";

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${expected}, got ${actual}`);

test("reproduces Glickman's original worked example", () => {
  const player = new Player(1500, 200);
  const games = [
    {opponent: new Player(1400, 30), score: 1},
    {opponent: new Player(1550, 100), score: 0},
    {opponent: new Player(1700, 300), score: 0},
  ];
  near(expectedScore(player, games[0].opponent), 0.639, 0.001);
  const after = rate(player, games);
  near(after.rating, 1464.106463, 0.000001);
  near(after.rd, 151.398902, 0.000001);
  assert.deepEqual(player, new Player(1500, 200));
});

test("field weights scale the outcome and information together", () => {
  const player = new Player(1500, 200);
  const win = {opponent: new Player(1500, 100), score: 1};
  const single = rate(player, [win]);
  const weighted = rate(player, [{...win, weight: 2}]);
  const repeated = rate(player, [win, win]);
  near(weighted.rating, repeated.rating);
  near(weighted.rd, repeated.rd);
  const half = rate(player, [{...win, weight: 0.5}]);
  assert.ok(half.rating > player.rating && half.rating < single.rating);
  assert.ok(half.rd < player.rd && half.rd > single.rd);
  near(rate(player, [{...win, weight: 0}]).rating, player.rating);
  near(rate(player, []).rd, player.rd);
  const draw = rate(player, [{...win, score: 0.5}]);
  near(draw.rating, player.rating);
  assert.ok(draw.rd < player.rd);
});

test("separate inactivity advances uncertainty with a ceiling", () => {
  const player = new Player(1500, 200);
  const aged = idle(player, {c: 30, periods: 4});
  near(aged.rd, Math.sqrt(200 ** 2 + 4 * 30 ** 2));
  assert.equal(aged.rating, player.rating);
  near(idle(player, {c: 30, periods: 10, maxRd: 205}).rd, 205);
  assert.deepEqual(player, new Player(1500, 200));
});

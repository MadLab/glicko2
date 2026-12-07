// Original Glicko, as described by Mark Glickman: https://www.glicko.net/glicko/glicko.pdf
const Q = Math.log(10) / 400;
const attenuation = rd => 1 / Math.hypot(1, Math.sqrt(3) * Q * rd / Math.PI);
const expected = (rating, opponentRating, g) => 1 / (1 + 10 ** (g * (opponentRating - rating) / 400));

export class Player {
  constructor(rating = 1500, rd = 350) {
    this.rating = rating;
    this.rd = rd;
  }
}

function checkRating(rating) {
  if (!Number.isFinite(rating)) throw new TypeError("Rating must be finite.");
}

function checkRd(rd) {
  if (!Number.isFinite(rd) || rd <= 0) throw new RangeError("Rating deviation must be positive and finite.");
}

/** Expected score for the player given the opponent's rating and deviation. */
export function expectedScore(player, opponent) {
  checkRating(player.rating);
  checkRating(opponent.rating);
  checkRd(opponent.rd);
  return expected(player.rating, opponent.rating, attenuation(opponent.rd));
}

/** Increase a player's deviation across elapsed periods using a configured Glicko c. */
export function idle(player, {c, periods = 1, maxRd = 350} = {}) {
  checkRating(player.rating);
  checkRd(player.rd);
  checkRd(maxRd);
  if (!Number.isFinite(c) || c < 0) throw new RangeError("c must be finite and nonnegative.");
  if (!Number.isFinite(periods) || periods < 0) throw new RangeError("Periods must be finite and nonnegative.");
  return new Player(player.rating, Math.min(maxRd, Math.hypot(player.rd, c * Math.sqrt(periods))));
}

/** Update from a rating period using the pre-period ratings and deviations. */
export function rate(player, games, {maxRd = 350} = {}) {
  checkRating(player.rating);
  checkRd(player.rd);
  checkRd(maxRd);
  let information = 0, residual = 0;
  for (const {opponent, score, weight = 1} of games) {
    checkRating(opponent.rating);
    checkRd(opponent.rd);
    if (!Number.isFinite(score) || score < 0 || score > 1) throw new RangeError("Score must be between 0 and 1.");
    if (!Number.isFinite(weight) || weight < 0) throw new RangeError("Weight must be finite and nonnegative.");
    const g = attenuation(opponent.rd);
    const expectation = expected(player.rating, opponent.rating, g);
    information += weight * g * g * expectation * (1 - expectation);
    residual += weight * g * (score - expectation);
  }
  const priorRd = Math.min(player.rd, maxRd);
  const rd = 1 / Math.sqrt(1 / priorRd ** 2 + Q ** 2 * information);
  return new Player(player.rating + Q * rd ** 2 * residual, rd);
}

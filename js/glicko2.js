// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2

const SCALE = 173.7178; // Glicko-2's scale factor (400 / ln 10)

/** A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
export class Player {
  constructor(rating = 1500, rd = 350, volatility = 0.06) { this.rating = rating; this.rd = rd; this.volatility = volatility; }
}

const g = phi => 1 / Math.sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI));
const e = (mu, muJ, phiJ) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/** The expected score of player against opponent (0 to 1), as in step 3 of the paper. */
export function expectedScore(player, opponent) {
  return e((player.rating - 1500) / SCALE, (opponent.rating - 1500) / SCALE, opponent.rd / SCALE);
}

/**
 * One rating period. Returns a new Player; player is not changed.
 * games: [{opponent, score, weight}]. opponent is a Player (or anything with rating and rd), taken from
 * before the period. score is 1 for a win, 0.5 for a draw and 0 for a loss. weight (1 if left out) lets a
 * game count for more or less; with every weight at 1 this is exactly the published method.
 * With no games, only the uncertainty grows. rd never goes above maxRd.
 */
export function rate(player, games, {tau = 0.5, maxRd = 350, epsilon = 1e-6} = {}) {
  const mu = (player.rating - 1500) / SCALE, phi = player.rd / SCALE, sigma = player.volatility, maxPhi = maxRd / SCALE;
  if (!games.length) return new Player(player.rating, Math.min(Math.sqrt(phi * phi + sigma * sigma), maxPhi) * SCALE, sigma);

  // Steps 3 and 4: the estimated variance v and the improvement delta
  let vInv = 0, dSum = 0;
  for (const {opponent, score, weight = 1} of games) {
    const muJ = (opponent.rating - 1500) / SCALE, phiJ = opponent.rd / SCALE, gj = g(phiJ), ej = e(mu, muJ, phiJ);
    vInv += weight * gj * gj * ej * (1 - ej);
    dSum += weight * gj * (score - ej);
  }
  const v = 1 / vInv, delta = v * dSum;

  // Step 5: the new volatility, by the Illinois algorithm as in the paper
  const a = Math.log(sigma * sigma), phi2 = phi * phi, tau2 = tau * tau;
  const f = x => { const ex = Math.exp(x), d = phi2 + v + ex; return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2; };
  let A = a, B;
  if (delta * delta > phi2 + v) B = Math.log(delta * delta - phi2 - v);
  else { let k = 1; while (f(a - k * tau) < 0) k++; B = a - k * tau; }
  let fA = f(A), fB = f(B);
  while (Math.abs(B - A) > epsilon) {
    const C = A + (A - B) * fA / (fB - fA), fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C; fB = fC;
  }
  const sigmaNew = Math.exp(A / 2);

  // Steps 6 to 8: the new uncertainty and rating
  const phiStar = Math.sqrt(phi2 + sigmaNew * sigmaNew);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * dSum;
  return new Player(muNew * SCALE + 1500, Math.min(phiNew, maxPhi) * SCALE, sigmaNew);
}

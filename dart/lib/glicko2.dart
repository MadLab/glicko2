// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
library glicko2;

import 'dart:math' as math;

/// Glicko-2's scale factor (400 / ln 10).
const double glicko2Scale = 173.7178;

/// A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06).
class Player {
  final double rating, rd, volatility;
  const Player([this.rating = 1500, this.rd = 350, this.volatility = 0.06]);
  @override
  String toString() => 'Player(rating: $rating, rd: $rd, volatility: $volatility)';
}

/// One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss.
/// A weight of 1 for every game is exactly the published method.
class Game {
  final Player opponent;
  final double score, weight;
  const Game(this.opponent, this.score, [this.weight = 1]);
}

double _g(double phi) => 1 / math.sqrt(1 + 3 * phi * phi / (math.pi * math.pi));
double _e(double mu, double muJ, double phiJ) => 1 / (1 + math.exp(-_g(phiJ) * (mu - muJ)));

/// The expected score of [player] against [opponent] (0 to 1), as in step 3 of the paper.
double expectedScore(Player player, Player opponent) =>
    _e((player.rating - 1500) / glicko2Scale, (opponent.rating - 1500) / glicko2Scale, opponent.rd / glicko2Scale);

/// One rating period. Opponents are taken from before the period. With no games, only the
/// uncertainty grows. rd never goes above [maxRd].
Player rate(Player player, List<Game> games, {double tau = 0.5, double maxRd = 350, double epsilon = 1e-6}) {
  final mu = (player.rating - 1500) / glicko2Scale, phi = player.rd / glicko2Scale, sigma = player.volatility;
  final maxPhi = maxRd / glicko2Scale;
  if (games.isEmpty) {
    return Player(player.rating, math.min(math.sqrt(phi * phi + sigma * sigma), maxPhi) * glicko2Scale, sigma);
  }

  // Steps 3 and 4: the estimated variance v and the improvement delta
  var vInv = 0.0, dSum = 0.0;
  for (final gm in games) {
    final muJ = (gm.opponent.rating - 1500) / glicko2Scale, phiJ = gm.opponent.rd / glicko2Scale;
    final gj = _g(phiJ), ej = _e(mu, muJ, phiJ);
    vInv += gm.weight * gj * gj * ej * (1 - ej);
    dSum += gm.weight * gj * (gm.score - ej);
  }
  final v = 1 / vInv, delta = v * dSum;

  // Step 5: the new volatility, by the Illinois algorithm as in the paper
  final a = math.log(sigma * sigma), phi2 = phi * phi, tau2 = tau * tau;
  double f(double x) {
    final ex = math.exp(x), d = phi2 + v + ex;
    return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2;
  }

  var bigA = a;
  double bigB;
  if (delta * delta > phi2 + v) {
    bigB = math.log(delta * delta - phi2 - v);
  } else {
    var k = 1;
    while (f(a - k * tau) < 0) {
      k++;
    }
    bigB = a - k * tau;
  }
  var fA = f(bigA), fB = f(bigB);
  while ((bigB - bigA).abs() > epsilon) {
    final c = bigA + (bigA - bigB) * fA / (fB - fA), fC = f(c);
    if (fC * fB <= 0) {
      bigA = bigB;
      fA = fB;
    } else {
      fA /= 2;
    }
    bigB = c;
    fB = fC;
  }
  final sigmaNew = math.exp(bigA / 2);

  // Steps 6 to 8: the new uncertainty and rating
  final phiStar = math.sqrt(phi2 + sigmaNew * sigmaNew);
  final phiNew = 1 / math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  final muNew = mu + phiNew * phiNew * dSum;
  return Player(muNew * glicko2Scale + 1500, math.min(phiNew, maxPhi) * glicko2Scale, sigmaNew);
}

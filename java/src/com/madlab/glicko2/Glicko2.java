// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
package com.madlab.glicko2;

import java.util.List;
import java.util.function.DoubleUnaryOperator;

public final class Glicko2 {
    /** Glicko-2's scale factor (400 / ln 10). */
    public static final double SCALE = 173.7178;

    /** A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
    public record Player(double rating, double rd, double volatility) {
        public Player() { this(1500, 350, 0.06); }
        public Player(double rating, double rd) { this(rating, rd, 0.06); }
    }

    /** One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss. A weight of 1 for every game is exactly the published method. */
    public record Game(Player opponent, double score, double weight) {
        public Game(Player opponent, double score) { this(opponent, score, 1); }
    }

    private Glicko2() {}

    private static double g(double phi) { return 1 / Math.sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI)); }
    private static double e(double mu, double muJ, double phiJ) { return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ))); }

    /** The expected score of player against opponent (0 to 1), as in step 3 of the paper. */
    public static double expectedScore(Player player, Player opponent) {
        return e((player.rating() - 1500) / SCALE, (opponent.rating() - 1500) / SCALE, opponent.rd() / SCALE);
    }

    /** One rating period with the standard settings (tau 0.5, rd at most 350). */
    public static Player rate(Player player, List<Game> games) { return rate(player, games, 0.5, 350, 1e-6); }

    /** One rating period. Opponents are taken from before the period. With no games, only the uncertainty grows. rd never goes above maxRd. */
    public static Player rate(Player player, List<Game> games, double tau, double maxRd, double epsilon) {
        double mu = (player.rating() - 1500) / SCALE, phi = player.rd() / SCALE, sigma = player.volatility(), maxPhi = maxRd / SCALE;
        if (games.isEmpty()) return new Player(player.rating(), Math.min(Math.sqrt(phi * phi + sigma * sigma), maxPhi) * SCALE, sigma);

        // Steps 3 and 4: the estimated variance v and the improvement delta
        double vInv = 0, dSum = 0;
        for (Game gm : games) {
            double muJ = (gm.opponent().rating() - 1500) / SCALE, phiJ = gm.opponent().rd() / SCALE, gj = g(phiJ), ej = e(mu, muJ, phiJ);
            vInv += gm.weight() * gj * gj * ej * (1 - ej);
            dSum += gm.weight() * gj * (gm.score() - ej);
        }
        final double v = 1 / vInv, delta = v * dSum;

        // Step 5: the new volatility, by the Illinois algorithm as in the paper
        final double a = Math.log(sigma * sigma), phi2 = phi * phi, tau2 = tau * tau;
        DoubleUnaryOperator f = x -> {
            double ex = Math.exp(x), d = phi2 + v + ex;
            return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2;
        };
        double A = a, B;
        if (delta * delta > phi2 + v) {
            B = Math.log(delta * delta - phi2 - v);
        } else {
            int k = 1;
            while (f.applyAsDouble(a - k * tau) < 0) k++;
            B = a - k * tau;
        }
        double fA = f.applyAsDouble(A), fB = f.applyAsDouble(B);
        while (Math.abs(B - A) > epsilon) {
            double C = A + (A - B) * fA / (fB - fA), fC = f.applyAsDouble(C);
            if (fC * fB <= 0) { A = B; fA = fB; } else { fA /= 2; }
            B = C; fB = fC;
        }
        double sigmaNew = Math.exp(A / 2);

        // Steps 6 to 8: the new uncertainty and rating
        double phiStar = Math.sqrt(phi2 + sigmaNew * sigmaNew);
        double phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
        double muNew = mu + phiNew * phiNew * dSum;
        return new Player(muNew * SCALE + 1500, Math.min(phiNew, maxPhi) * SCALE, sigmaNew);
    }
}

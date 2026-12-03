// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
using System;
using System.Collections.Generic;

namespace MadLab.Glicko2
{
    /// <summary>A rating (1500 to start), its uncertainty (Rd, 350 to start) and its volatility (0.06).</summary>
    public readonly record struct Player(double Rating = 1500, double Rd = 350, double Volatility = 0.06);

    /// <summary>One game in a rating period: Score is 1 for a win, 0.5 for a draw, 0 for a loss. A Weight of 1 for every game is exactly the published method.</summary>
    public readonly record struct Game(Player Opponent, double Score, double Weight = 1);

    public static class Glicko2
    {
        /// <summary>Glicko-2's scale factor (400 / ln 10).</summary>
        public const double Scale = 173.7178;

        private static double G(double phi) => 1 / Math.Sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI));
        private static double E(double mu, double muJ, double phiJ) => 1 / (1 + Math.Exp(-G(phiJ) * (mu - muJ)));

        /// <summary>The expected score of player against opponent (0 to 1), as in step 3 of the paper.</summary>
        public static double ExpectedScore(Player player, Player opponent) =>
            E((player.Rating - 1500) / Scale, (opponent.Rating - 1500) / Scale, opponent.Rd / Scale);

        /// <summary>One rating period. Opponents are taken from before the period. With no games, only the uncertainty grows. Rd never goes above maxRd.</summary>
        public static Player Rate(Player player, IReadOnlyList<Game> games, double tau = 0.5, double maxRd = 350, double epsilon = 1e-6)
        {
            double mu = (player.Rating - 1500) / Scale, phi = player.Rd / Scale, sigma = player.Volatility, maxPhi = maxRd / Scale;
            if (games.Count == 0) return new Player(player.Rating, Math.Min(Math.Sqrt(phi * phi + sigma * sigma), maxPhi) * Scale, sigma);

            // Steps 3 and 4: the estimated variance v and the improvement delta
            double vInv = 0, dSum = 0;
            foreach (var gm in games)
            {
                double muJ = (gm.Opponent.Rating - 1500) / Scale, phiJ = gm.Opponent.Rd / Scale, gj = G(phiJ), ej = E(mu, muJ, phiJ);
                vInv += gm.Weight * gj * gj * ej * (1 - ej);
                dSum += gm.Weight * gj * (gm.Score - ej);
            }
            double v = 1 / vInv, delta = v * dSum;

            // Step 5: the new volatility, by the Illinois algorithm as in the paper
            double a = Math.Log(sigma * sigma), phi2 = phi * phi, tau2 = tau * tau;
            double F(double x)
            {
                double ex = Math.Exp(x), d = phi2 + v + ex;
                return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2;
            }
            double A = a, B;
            if (delta * delta > phi2 + v) B = Math.Log(delta * delta - phi2 - v);
            else
            {
                int k = 1;
                while (F(a - k * tau) < 0) k++;
                B = a - k * tau;
            }
            double fA = F(A), fB = F(B);
            while (Math.Abs(B - A) > epsilon)
            {
                double C = A + (A - B) * fA / (fB - fA), fC = F(C);
                if (fC * fB <= 0) { A = B; fA = fB; } else { fA /= 2; }
                B = C; fB = fC;
            }
            double sigmaNew = Math.Exp(A / 2);

            // Steps 6 to 8: the new uncertainty and rating
            double phiStar = Math.Sqrt(phi2 + sigmaNew * sigmaNew);
            double phiNew = 1 / Math.Sqrt(1 / (phiStar * phiStar) + 1 / v);
            double muNew = mu + phiNew * phiNew * dSum;
            return new Player(muNew * Scale + 1500, Math.Min(phiNew, maxPhi) * Scale, sigmaNew);
        }
    }
}

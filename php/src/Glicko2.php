<?php
// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2

namespace MadLab\Glicko2;

/** A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
final class Player
{
    public function __construct(public float $rating = 1500.0, public float $rd = 350.0, public float $volatility = 0.06) {}
}

/** One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss. */
final class Game
{
    public function __construct(public Player $opponent, public float $score, public float $weight = 1.0) {}
}

final class Glicko2
{
    public const SCALE = 173.7178; // Glicko-2's scale factor (400 / ln 10)

    private static function g(float $phi): float { return 1.0 / sqrt(1.0 + 3.0 * $phi * $phi / (M_PI * M_PI)); }
    private static function e(float $mu, float $muJ, float $phiJ): float { return 1.0 / (1.0 + exp(-self::g($phiJ) * ($mu - $muJ))); }

    /** The expected score of $player against $opponent (0 to 1), as in step 3 of the paper. */
    public static function expectedScore(Player $player, Player $opponent): float
    {
        return self::e(($player->rating - 1500.0) / self::SCALE, ($opponent->rating - 1500.0) / self::SCALE, $opponent->rd / self::SCALE);
    }

    /**
     * One rating period. Returns a new Player; $player is not changed.
     * $games: a list of Game, with opponents taken from before the period. A weight of 1 for every game
     * is exactly the published method. With no games, only the uncertainty grows. rd never goes above $maxRd.
     * @param Game[] $games
     */
    public static function rate(Player $player, array $games, float $tau = 0.5, float $maxRd = 350.0, float $epsilon = 1e-6): Player
    {
        $mu = ($player->rating - 1500.0) / self::SCALE; $phi = $player->rd / self::SCALE; $sigma = $player->volatility;
        $maxPhi = $maxRd / self::SCALE;
        if (!$games) return new Player($player->rating, min(sqrt($phi * $phi + $sigma * $sigma), $maxPhi) * self::SCALE, $sigma);

        // Steps 3 and 4: the estimated variance v and the improvement delta
        $vInv = 0.0; $dSum = 0.0;
        foreach ($games as $game) {
            $muJ = ($game->opponent->rating - 1500.0) / self::SCALE; $phiJ = $game->opponent->rd / self::SCALE;
            $g = self::g($phiJ); $e = self::e($mu, $muJ, $phiJ);
            $vInv += $game->weight * $g * $g * $e * (1.0 - $e);
            $dSum += $game->weight * $g * ($game->score - $e);
        }
        $v = 1.0 / $vInv; $delta = $v * $dSum;

        // Step 5: the new volatility, by the Illinois algorithm as in the paper
        $a = log($sigma * $sigma); $phi2 = $phi * $phi; $tau2 = $tau * $tau;
        $f = function (float $x) use ($delta, $phi2, $v, $a, $tau2): float {
            $ex = exp($x); $d = $phi2 + $v + $ex;
            return $ex * ($delta * $delta - $phi2 - $v - $ex) / (2.0 * $d * $d) - ($x - $a) / $tau2;
        };
        $A = $a;
        if ($delta * $delta > $phi2 + $v) {
            $B = log($delta * $delta - $phi2 - $v);
        } else {
            $k = 1;
            while ($f($a - $k * $tau) < 0) $k++;
            $B = $a - $k * $tau;
        }
        $fA = $f($A); $fB = $f($B);
        while (abs($B - $A) > $epsilon) {
            $C = $A + ($A - $B) * $fA / ($fB - $fA); $fC = $f($C);
            if ($fC * $fB <= 0) { $A = $B; $fA = $fB; } else { $fA /= 2.0; }
            $B = $C; $fB = $fC;
        }
        $sigmaNew = exp($A / 2.0);

        // Steps 6 to 8: the new uncertainty and rating
        $phiStar = sqrt($phi2 + $sigmaNew * $sigmaNew);
        $phiNew = 1.0 / sqrt(1.0 / ($phiStar * $phiStar) + 1.0 / $v);
        $muNew = $mu + $phiNew * $phiNew * $dSum;
        return new Player($muNew * self::SCALE + 1500.0, min($phiNew, $maxPhi) * self::SCALE, $sigmaNew);
    }
}

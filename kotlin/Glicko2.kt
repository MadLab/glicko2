// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
package com.madlab.glicko2

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.min
import kotlin.math.sqrt

/** Glicko-2's scale factor (400 / ln 10). */
const val SCALE = 173.7178

/** A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
data class Player(val rating: Double = 1500.0, val rd: Double = 350.0, val volatility: Double = 0.06)

/** One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss. A weight of 1 for every game is exactly the published method. */
data class Game(val opponent: Player, val score: Double, val weight: Double = 1.0)

private fun g(phi: Double) = 1.0 / sqrt(1.0 + 3.0 * phi * phi / (PI * PI))
private fun e(mu: Double, muJ: Double, phiJ: Double) = 1.0 / (1.0 + exp(-g(phiJ) * (mu - muJ)))

/** The expected score of player against opponent (0 to 1), as in step 3 of the paper. */
fun expectedScore(player: Player, opponent: Player): Double =
    e((player.rating - 1500.0) / SCALE, (opponent.rating - 1500.0) / SCALE, opponent.rd / SCALE)

/** One rating period. Opponents are taken from before the period. With no games, only the uncertainty grows. rd never goes above maxRd. */
fun rate(player: Player, games: List<Game>, tau: Double = 0.5, maxRd: Double = 350.0, epsilon: Double = 1e-6): Player {
    val mu = (player.rating - 1500.0) / SCALE
    val phi = player.rd / SCALE
    val sigma = player.volatility
    val maxPhi = maxRd / SCALE
    if (games.isEmpty()) return Player(player.rating, min(sqrt(phi * phi + sigma * sigma), maxPhi) * SCALE, sigma)

    // Steps 3 and 4: the estimated variance v and the improvement delta
    var vInv = 0.0
    var dSum = 0.0
    for (gm in games) {
        val muJ = (gm.opponent.rating - 1500.0) / SCALE
        val phiJ = gm.opponent.rd / SCALE
        val gj = g(phiJ)
        val ej = e(mu, muJ, phiJ)
        vInv += gm.weight * gj * gj * ej * (1.0 - ej)
        dSum += gm.weight * gj * (gm.score - ej)
    }
    val v = 1.0 / vInv
    val delta = v * dSum

    // Step 5: the new volatility, by the Illinois algorithm as in the paper
    val a = ln(sigma * sigma)
    val phi2 = phi * phi
    val tau2 = tau * tau
    fun f(x: Double): Double {
        val ex = exp(x)
        val d = phi2 + v + ex
        return ex * (delta * delta - phi2 - v - ex) / (2.0 * d * d) - (x - a) / tau2
    }
    var bigA = a
    var bigB: Double
    if (delta * delta > phi2 + v) {
        bigB = ln(delta * delta - phi2 - v)
    } else {
        var k = 1
        while (f(a - k * tau) < 0) k++
        bigB = a - k * tau
    }
    var fA = f(bigA)
    var fB = f(bigB)
    while (abs(bigB - bigA) > epsilon) {
        val c = bigA + (bigA - bigB) * fA / (fB - fA)
        val fC = f(c)
        if (fC * fB <= 0) { bigA = bigB; fA = fB } else { fA /= 2.0 }
        bigB = c; fB = fC
    }
    val sigmaNew = exp(bigA / 2.0)

    // Steps 6 to 8: the new uncertainty and rating
    val phiStar = sqrt(phi2 + sigmaNew * sigmaNew)
    val phiNew = 1.0 / sqrt(1.0 / (phiStar * phiStar) + 1.0 / v)
    val muNew = mu + phiNew * phiNew * dSum
    return Player(muNew * SCALE + 1500.0, min(phiNew, maxPhi) * SCALE, sigmaNew)
}

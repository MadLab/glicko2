// Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
import Foundation

/// Glicko-2's scale factor (400 / ln 10).
public let glicko2Scale = 173.7178

/// A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06).
public struct Player: Equatable {
    public var rating: Double
    public var rd: Double
    public var volatility: Double
    public init(rating: Double = 1500, rd: Double = 350, volatility: Double = 0.06) {
        self.rating = rating; self.rd = rd; self.volatility = volatility
    }
}

/// One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss.
/// A weight of 1 for every game is exactly the published method.
public struct Game {
    public var opponent: Player
    public var score: Double
    public var weight: Double
    public init(opponent: Player, score: Double, weight: Double = 1) {
        self.opponent = opponent; self.score = score; self.weight = weight
    }
}

private func g(_ phi: Double) -> Double { 1 / (1 + 3 * phi * phi / (Double.pi * Double.pi)).squareRoot() }
private func e(_ mu: Double, _ muJ: Double, _ phiJ: Double) -> Double { 1 / (1 + exp(-g(phiJ) * (mu - muJ))) }

/// The expected score of player against opponent (0 to 1), as in step 3 of the paper.
public func expectedScore(_ player: Player, against opponent: Player) -> Double {
    e((player.rating - 1500) / glicko2Scale, (opponent.rating - 1500) / glicko2Scale, opponent.rd / glicko2Scale)
}

/// One rating period. Opponents are taken from before the period. With no games, only the
/// uncertainty grows. rd never goes above maxRd.
public func rate(_ player: Player, games: [Game], tau: Double = 0.5, maxRd: Double = 350, epsilon: Double = 1e-6) -> Player {
    let mu = (player.rating - 1500) / glicko2Scale, phi = player.rd / glicko2Scale, sigma = player.volatility
    let maxPhi = maxRd / glicko2Scale
    if games.isEmpty {
        return Player(rating: player.rating, rd: min((phi * phi + sigma * sigma).squareRoot(), maxPhi) * glicko2Scale, volatility: sigma)
    }

    // Steps 3 and 4: the estimated variance v and the improvement delta
    var vInv = 0.0, dSum = 0.0
    for gm in games {
        let muJ = (gm.opponent.rating - 1500) / glicko2Scale, phiJ = gm.opponent.rd / glicko2Scale
        let gj = g(phiJ), ej = e(mu, muJ, phiJ)
        vInv += gm.weight * gj * gj * ej * (1 - ej)
        dSum += gm.weight * gj * (gm.score - ej)
    }
    let v = 1 / vInv, delta = v * dSum

    // Step 5: the new volatility, by the Illinois algorithm as in the paper
    let a = log(sigma * sigma), phi2 = phi * phi, tau2 = tau * tau
    func f(_ x: Double) -> Double {
        let ex = exp(x), d = phi2 + v + ex
        return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2
    }
    var A = a, B: Double
    if delta * delta > phi2 + v {
        B = log(delta * delta - phi2 - v)
    } else {
        var k = 1.0
        while f(a - k * tau) < 0 { k += 1 }
        B = a - k * tau
    }
    var fA = f(A), fB = f(B)
    while abs(B - A) > epsilon {
        let C = A + (A - B) * fA / (fB - fA), fC = f(C)
        if fC * fB <= 0 { A = B; fA = fB } else { fA /= 2 }
        B = C; fB = fC
    }
    let sigmaNew = exp(A / 2)

    // Steps 6 to 8: the new uncertainty and rating
    let phiStar = (phi2 + sigmaNew * sigmaNew).squareRoot()
    let phiNew = 1 / (1 / (phiStar * phiStar) + 1 / v).squareRoot()
    let muNew = mu + phiNew * phiNew * dSum
    return Player(rating: muNew * glicko2Scale + 1500, rd: min(phiNew, maxPhi) * glicko2Scale, volatility: sigmaNew)
}

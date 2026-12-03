//! Glicko-2 ratings, exactly as published by Mark Glickman: <http://www.glicko.net/glicko/glicko2.pdf>
//!
//! One small file with no dependencies. By MadLab: <https://github.com/MadLab/glicko2>

use std::f64::consts::PI;

/// Glicko-2's scale factor (400 / ln 10).
pub const SCALE: f64 = 173.7178;

/// A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Player {
    pub rating: f64,
    pub rd: f64,
    pub volatility: f64,
}

impl Default for Player {
    fn default() -> Self {
        Player { rating: 1500.0, rd: 350.0, volatility: 0.06 }
    }
}

/// One game in a rating period. score is 1 for a win, 0.5 for a draw and 0 for a loss.
/// weight lets a game count for more or less; 1 for every game is exactly the published method.
#[derive(Clone, Copy, Debug)]
pub struct Game {
    pub opponent: Player,
    pub score: f64,
    pub weight: f64,
}

/// The system's settings.
#[derive(Clone, Copy, Debug)]
pub struct Options {
    pub tau: f64,
    pub max_rd: f64,
    pub epsilon: f64,
}

impl Default for Options {
    fn default() -> Self {
        Options { tau: 0.5, max_rd: 350.0, epsilon: 1e-6 }
    }
}

fn g(phi: f64) -> f64 {
    1.0 / (1.0 + 3.0 * phi * phi / (PI * PI)).sqrt()
}

fn e(mu: f64, mu_j: f64, phi_j: f64) -> f64 {
    1.0 / (1.0 + (-g(phi_j) * (mu - mu_j)).exp())
}

/// The expected score of `player` against `opponent` (0 to 1), as in step 3 of the paper.
pub fn expected_score(player: &Player, opponent: &Player) -> f64 {
    e((player.rating - 1500.0) / SCALE, (opponent.rating - 1500.0) / SCALE, opponent.rd / SCALE)
}

/// One rating period. Opponents are taken from before the period. With no games, only the
/// uncertainty grows. rd never goes above `opt.max_rd`.
pub fn rate(player: &Player, games: &[Game], opt: &Options) -> Player {
    let (mu, phi, sigma) = ((player.rating - 1500.0) / SCALE, player.rd / SCALE, player.volatility);
    let max_phi = opt.max_rd / SCALE;
    if games.is_empty() {
        return Player { rating: player.rating, rd: (phi * phi + sigma * sigma).sqrt().min(max_phi) * SCALE, volatility: sigma };
    }

    // Steps 3 and 4: the estimated variance v and the improvement delta
    let (mut v_inv, mut d_sum) = (0.0, 0.0);
    for gm in games {
        let (mu_j, phi_j) = ((gm.opponent.rating - 1500.0) / SCALE, gm.opponent.rd / SCALE);
        let (gj, ej) = (g(phi_j), e(mu, mu_j, phi_j));
        v_inv += gm.weight * gj * gj * ej * (1.0 - ej);
        d_sum += gm.weight * gj * (gm.score - ej);
    }
    let v = 1.0 / v_inv;
    let delta = v * d_sum;

    // Step 5: the new volatility, by the Illinois algorithm as in the paper
    let (a, phi2, tau) = ((sigma * sigma).ln(), phi * phi, opt.tau);
    let f = |x: f64| {
        let ex = x.exp();
        let d = phi2 + v + ex;
        ex * (delta * delta - phi2 - v - ex) / (2.0 * d * d) - (x - a) / (tau * tau)
    };
    let mut big_a = a;
    let mut big_b = if delta * delta > phi2 + v {
        (delta * delta - phi2 - v).ln()
    } else {
        let mut k = 1.0;
        while f(a - k * tau) < 0.0 {
            k += 1.0;
        }
        a - k * tau
    };
    let (mut f_a, mut f_b) = (f(big_a), f(big_b));
    while (big_b - big_a).abs() > opt.epsilon {
        let c = big_a + (big_a - big_b) * f_a / (f_b - f_a);
        let f_c = f(c);
        if f_c * f_b <= 0.0 {
            big_a = big_b;
            f_a = f_b;
        } else {
            f_a /= 2.0;
        }
        big_b = c;
        f_b = f_c;
    }
    let sigma_new = (big_a / 2.0).exp();

    // Steps 6 to 8: the new uncertainty and rating
    let phi_star = (phi2 + sigma_new * sigma_new).sqrt();
    let phi_new = 1.0 / (1.0 / (phi_star * phi_star) + 1.0 / v).sqrt();
    let mu_new = mu + phi_new * phi_new * d_sum;
    Player { rating: mu_new * SCALE + 1500.0, rd: phi_new.min(max_phi) * SCALE, volatility: sigma_new }
}

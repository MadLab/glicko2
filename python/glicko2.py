"""Glicko-2 ratings, exactly as published by Mark Glickman:
http://www.glicko.net/glicko/glicko2.pdf

One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
"""
import math

__all__ = ["Player", "rate", "expected_score"]

SCALE = 173.7178  # Glicko-2's scale factor (400 / ln 10)


class Player:
    """A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06)."""

    __slots__ = ("rating", "rd", "volatility")

    def __init__(self, rating=1500.0, rd=350.0, volatility=0.06):
        self.rating, self.rd, self.volatility = float(rating), float(rd), float(volatility)

    def __repr__(self):
        return f"Player(rating={self.rating:.2f}, rd={self.rd:.2f}, volatility={self.volatility:.6f})"


def _g(phi):
    return 1.0 / math.sqrt(1.0 + 3.0 * phi * phi / (math.pi * math.pi))


def _e(mu, mu_j, phi_j):
    return 1.0 / (1.0 + math.exp(-_g(phi_j) * (mu - mu_j)))


def expected_score(player, opponent):
    """The expected score of player against opponent (0 to 1), as in step 3 of the paper."""
    return _e((player.rating - 1500.0) / SCALE, (opponent.rating - 1500.0) / SCALE, opponent.rd / SCALE)


def rate(player, games, tau=0.5, max_rd=350.0, epsilon=1e-6):
    """One rating period. Returns a new Player; player is not changed.

    games: a list of (opponent, score) or (opponent, score, weight). opponent is a Player
    (or anything with rating and rd), taken from before the period. score is 1 for a win,
    0.5 for a draw and 0 for a loss. weight (1 if left out) lets a game count for more or
    less; with every weight at 1 this is exactly the published method.
    With no games, only the uncertainty grows. rd never goes above max_rd.
    """
    mu, phi, sigma = (player.rating - 1500.0) / SCALE, player.rd / SCALE, player.volatility
    max_phi = max_rd / SCALE
    if not games:
        return Player(player.rating, min(math.sqrt(phi * phi + sigma * sigma), max_phi) * SCALE, sigma)

    # Steps 3 and 4: the estimated variance v and the improvement delta
    v_inv, d_sum = 0.0, 0.0
    for game in games:
        opp, s = game[0], game[1]
        w = game[2] if len(game) > 2 else 1.0
        mu_j, phi_j = (opp.rating - 1500.0) / SCALE, opp.rd / SCALE
        g, e = _g(phi_j), _e(mu, mu_j, phi_j)
        v_inv += w * g * g * e * (1.0 - e)
        d_sum += w * g * (s - e)
    v = 1.0 / v_inv
    delta = v * d_sum

    # Step 5: the new volatility, by the Illinois algorithm as in the paper
    a, phi2, tau2 = math.log(sigma * sigma), phi * phi, tau * tau

    def f(x):
        ex = math.exp(x)
        d = phi2 + v + ex
        return ex * (delta * delta - phi2 - v - ex) / (2.0 * d * d) - (x - a) / tau2

    A = a
    if delta * delta > phi2 + v:
        B = math.log(delta * delta - phi2 - v)
    else:
        k = 1
        while f(a - k * tau) < 0:
            k += 1
        B = a - k * tau
    fA, fB = f(A), f(B)
    while abs(B - A) > epsilon:
        C = A + (A - B) * fA / (fB - fA)
        fC = f(C)
        if fC * fB <= 0:
            A, fA = B, fB
        else:
            fA /= 2.0
        B, fB = C, fC
    sigma_new = math.exp(A / 2.0)

    # Steps 6 to 8: the new uncertainty and rating
    phi_star = math.sqrt(phi2 + sigma_new * sigma_new)
    phi_new = 1.0 / math.sqrt(1.0 / (phi_star * phi_star) + 1.0 / v)
    mu_new = mu + phi_new * phi_new * d_sum
    return Player(mu_new * SCALE + 1500.0, min(phi_new, max_phi) * SCALE, sigma_new)

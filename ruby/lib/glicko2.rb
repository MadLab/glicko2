# Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
# One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2

module Glicko2
  SCALE = 173.7178 # Glicko-2's scale factor (400 / ln 10)

  # A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06).
  Player = Struct.new(:rating, :rd, :volatility) do
    def initialize(rating = 1500.0, rd = 350.0, volatility = 0.06)
      super(rating.to_f, rd.to_f, volatility.to_f)
    end
  end

  # One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss.
  # A weight of 1 for every game is exactly the published method.
  Game = Struct.new(:opponent, :score, :weight) do
    def initialize(opponent, score, weight = 1.0)
      super(opponent, score.to_f, weight.to_f)
    end
  end

  def self.g(phi) = 1.0 / Math.sqrt(1.0 + 3.0 * phi * phi / (Math::PI * Math::PI))
  def self.e(mu, mu_j, phi_j) = 1.0 / (1.0 + Math.exp(-g(phi_j) * (mu - mu_j)))
  private_class_method :g, :e

  # The expected score of player against opponent (0 to 1), as in step 3 of the paper.
  def self.expected_score(player, opponent)
    e((player.rating - 1500.0) / SCALE, (opponent.rating - 1500.0) / SCALE, opponent.rd / SCALE)
  end

  # One rating period. Returns a new Player; player is not changed. Opponents are taken from before
  # the period. With no games, only the uncertainty grows. rd never goes above max_rd.
  def self.rate(player, games, tau: 0.5, max_rd: 350.0, epsilon: 1e-6)
    mu, phi, sigma = (player.rating - 1500.0) / SCALE, player.rd / SCALE, player.volatility
    max_phi = max_rd / SCALE
    return Player.new(player.rating, [Math.sqrt(phi * phi + sigma * sigma), max_phi].min * SCALE, sigma) if games.empty?

    # Steps 3 and 4: the estimated variance v and the improvement delta
    v_inv = d_sum = 0.0
    games.each do |gm|
      mu_j, phi_j = (gm.opponent.rating - 1500.0) / SCALE, gm.opponent.rd / SCALE
      gj, ej = g(phi_j), e(mu, mu_j, phi_j)
      v_inv += gm.weight * gj * gj * ej * (1.0 - ej)
      d_sum += gm.weight * gj * (gm.score - ej)
    end
    v = 1.0 / v_inv
    delta = v * d_sum

    # Step 5: the new volatility, by the Illinois algorithm as in the paper
    a, phi2, tau2 = Math.log(sigma * sigma), phi * phi, tau * tau
    f = lambda do |x|
      ex = Math.exp(x)
      d = phi2 + v + ex
      ex * (delta * delta - phi2 - v - ex) / (2.0 * d * d) - (x - a) / tau2
    end
    big_a = a
    if delta * delta > phi2 + v
      big_b = Math.log(delta * delta - phi2 - v)
    else
      k = 1
      k += 1 while f.(a - k * tau) < 0
      big_b = a - k * tau
    end
    f_a, f_b = f.(big_a), f.(big_b)
    while (big_b - big_a).abs > epsilon
      c = big_a + (big_a - big_b) * f_a / (f_b - f_a)
      f_c = f.(c)
      if f_c * f_b <= 0
        big_a, f_a = big_b, f_b
      else
        f_a /= 2.0
      end
      big_b, f_b = c, f_c
    end
    sigma_new = Math.exp(big_a / 2.0)

    # Steps 6 to 8: the new uncertainty and rating
    phi_star = Math.sqrt(phi2 + sigma_new * sigma_new)
    phi_new = 1.0 / Math.sqrt(1.0 / (phi_star * phi_star) + 1.0 / v)
    mu_new = mu + phi_new * phi_new * d_sum
    Player.new(mu_new * SCALE + 1500.0, [phi_new, max_phi].min * SCALE, sigma_new)
  end
end

-- Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
-- One small file with no dependencies (Lua 5.1 to 5.4, LuaJIT, Luau). By MadLab: https://github.com/MadLab/glicko2

local glicko2 = {}

glicko2.SCALE = 173.7178 -- Glicko-2's scale factor (400 / ln 10)
local SCALE, PI = glicko2.SCALE, math.pi

-- A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06).
function glicko2.player(rating, rd, volatility)
  return { rating = rating or 1500, rd = rd or 350, volatility = volatility or 0.06 }
end

local function g(phi) return 1 / math.sqrt(1 + 3 * phi * phi / (PI * PI)) end
local function e(mu, muJ, phiJ) return 1 / (1 + math.exp(-g(phiJ) * (mu - muJ))) end

-- The expected score of player against opponent (0 to 1), as in step 3 of the paper.
function glicko2.expected_score(player, opponent)
  return e((player.rating - 1500) / SCALE, (opponent.rating - 1500) / SCALE, opponent.rd / SCALE)
end

-- One rating period. Returns a new player; player is not changed.
-- games: a list of { opponent = player, score = 1 | 0.5 | 0, weight = 1 (optional) }, with opponents
-- taken from before the period. options (optional): { tau = 0.5, max_rd = 350, epsilon = 1e-6 }.
-- With no games, only the uncertainty grows. rd never goes above max_rd.
function glicko2.rate(player, games, options)
  options = options or {}
  local tau, max_rd, epsilon = options.tau or 0.5, options.max_rd or 350, options.epsilon or 1e-6
  local mu, phi, sigma = (player.rating - 1500) / SCALE, player.rd / SCALE, player.volatility
  local max_phi = max_rd / SCALE
  if #games == 0 then
    return glicko2.player(player.rating, math.min(math.sqrt(phi * phi + sigma * sigma), max_phi) * SCALE, sigma)
  end

  -- Steps 3 and 4: the estimated variance v and the improvement delta
  local v_inv, d_sum = 0, 0
  for _, gm in ipairs(games) do
    local w = gm.weight or 1
    local muJ, phiJ = (gm.opponent.rating - 1500) / SCALE, gm.opponent.rd / SCALE
    local gj, ej = g(phiJ), e(mu, muJ, phiJ)
    v_inv = v_inv + w * gj * gj * ej * (1 - ej)
    d_sum = d_sum + w * gj * (gm.score - ej)
  end
  local v = 1 / v_inv
  local delta = v * d_sum

  -- Step 5: the new volatility, by the Illinois algorithm as in the paper
  local a, phi2, tau2 = math.log(sigma * sigma), phi * phi, tau * tau
  local function f(x)
    local ex = math.exp(x)
    local d = phi2 + v + ex
    return ex * (delta * delta - phi2 - v - ex) / (2 * d * d) - (x - a) / tau2
  end
  local A, B = a, nil
  if delta * delta > phi2 + v then
    B = math.log(delta * delta - phi2 - v)
  else
    local k = 1
    while f(a - k * tau) < 0 do k = k + 1 end
    B = a - k * tau
  end
  local fA, fB = f(A), f(B)
  while math.abs(B - A) > epsilon do
    local C = A + (A - B) * fA / (fB - fA)
    local fC = f(C)
    if fC * fB <= 0 then
      A, fA = B, fB
    else
      fA = fA / 2
    end
    B, fB = C, fC
  end
  local sigma_new = math.exp(A / 2)

  -- Steps 6 to 8: the new uncertainty and rating
  local phi_star = math.sqrt(phi2 + sigma_new * sigma_new)
  local phi_new = 1 / math.sqrt(1 / (phi_star * phi_star) + 1 / v)
  local mu_new = mu + phi_new * phi_new * d_sum
  return glicko2.player(mu_new * SCALE + 1500, math.min(phi_new, max_phi) * SCALE, sigma_new)
end

return glicko2

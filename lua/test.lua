-- Checks the Lua version against Glickman's example and tests/cases.txt. Run (in lua/): lua test.lua
package.path = "./?.lua;" .. package.path
local glicko2 = require("glicko2")
local P = glicko2.player

local q = glicko2.rate(P(1500, 200), {
  { opponent = P(1400, 30), score = 1 }, { opponent = P(1550, 100), score = 0 }, { opponent = P(1700, 300), score = 0 } })
assert(math.abs(q.rating - 1464.06) < 0.01 and math.abs(q.rd - 151.52) < 0.01 and math.abs(q.volatility - 0.05999) < 0.00001, "paper example failed")

local function nums(s)
  local t = {}
  for x in s:gmatch("%S+") do t[#t + 1] = tonumber(x) end
  return t
end

local total, bad, cur = 0, 0, nil
for raw in io.lines(arg[1] or "../tests/cases.txt") do
  local line = raw:match("^%s*(.-)%s*$")
  if line ~= "" and line:sub(1, 1) ~= "#" then
    local key, rest = line:match("^(%S+)%s*(.*)$")
    if key == "case" then cur = { name = rest, games = {}, opt = {} }
    elseif key == "player" then local n = nums(rest); cur.player = P(n[1], n[2], n[3])
    elseif key == "tau" then cur.opt.tau = nums(rest)[1]
    elseif key == "max_rd" then cur.opt.max_rd = nums(rest)[1]
    elseif key == "game" then local n = nums(rest); cur.games[#cur.games + 1] = { opponent = P(n[1], n[2]), score = n[3], weight = n[4] }
    elseif key == "expect" then
      local n = nums(rest)
      total = total + 1
      local r = glicko2.rate(cur.player, cur.games, cur.opt)
      if math.abs(r.rating - n[1]) > 1e-6 or math.abs(r.rd - n[2]) > 1e-6 or math.abs(r.volatility - n[3]) > 1e-9 then
        bad = bad + 1
        print("FAIL " .. cur.name)
      end
    end
  end
end
print(("lua: %d of %d cases pass"):format(total - bad, total))
os.exit(bad == 0 and 0 or 1)

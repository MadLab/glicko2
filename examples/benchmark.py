import math
import platform
import time

from glicko2 import Player, rate

player = Player(1500, 200)
games = [(Player(1400, 30), 1), (Player(1550, 100), 0), (Player(1700, 300), 0)]

result = rate(player, games)
assert math.isclose(result.rating, 1464.05, abs_tol=0.005)
assert math.isclose(result.rd, 151.52, abs_tol=0.005)
assert math.isclose(result.volatility, 0.059996, abs_tol=0.0000005)

for _ in range(10_000):
    rate(player, games)
updates = 100_000
checksum = 0.0
start = time.perf_counter()
for _ in range(updates):
    checksum += rate(player, games).rating
elapsed = time.perf_counter() - start

print(f"Python {platform.python_version()} {platform.machine()}: {updates / elapsed:.0f} updates/s")
print(f"Result: {result.rating:.2f} / {result.rd:.2f} / {result.volatility:.6f}")
print(f"Mean rating: {checksum / updates:.6f}")

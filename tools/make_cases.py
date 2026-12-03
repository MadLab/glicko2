"""Writes tests/cases.txt, the test cases every language must pass, from the Python version.

Run from the repository root: python3 tools/make_cases.py
"""
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "python"))
from glicko2 import Player, rate  # noqa: E402

cases = []


def case(name, player, games, tau=0.5, max_rd=350.0):
    cases.append((name, player, games, tau, max_rd, rate(player, games, tau=tau, max_rd=max_rd)))


P = Player
case("Glickman's worked example", P(1500, 200, 0.06), [(P(1400, 30), 1), (P(1550, 100), 0), (P(1700, 300), 0)])
case("no games: only the uncertainty grows", P(1620, 80, 0.06), [])
case("no games: uncertainty stops at 350", P(1500, 349, 0.06), [])
case("a newcomer's first win", P(), [(P(1500, 350), 1)])
case("a draw between equals", P(1700, 60, 0.06), [(P(1700, 60), 0.5)])
case("a big upset", P(1200, 50, 0.06), [(P(2200, 40), 1), (P(2150, 45), 1)])
case("a big upset with a low tau", P(1200, 50, 0.06), [(P(2200, 40), 1), (P(2150, 45), 1)], tau=0.3)
case("a high tau", P(1500, 200, 0.06), [(P(1400, 30), 1), (P(1550, 100), 0), (P(1700, 300), 0)], tau=1.2)
case("weighted games", P(1550, 120, 0.06), [(P(1500, 90), 1, 0.5), (P(1610, 70), 0, 0.25), (P(1480, 200), 1, 2)])
case("many wins against weak players", P(1800, 70, 0.06), [(P(1300 + 10 * i, 60), 1) for i in range(12)])
case("a lower uncertainty cap", P(1500, 140, 0.09), [], max_rd=150)

rng = random.Random(2026)
for i in range(40):
    player = P(rng.uniform(900, 2300), rng.uniform(30, 350), rng.uniform(0.03, 0.1))
    games = []
    for _ in range(rng.randint(1, 9)):
        opp = P(rng.uniform(900, 2300), rng.uniform(30, 350))
        s = rng.choice([0, 0.5, 1, 1, 0])
        games.append((opp, s, round(rng.uniform(0.1, 2), 3)) if rng.random() < 0.3 else (opp, s))
    case(f"random {i + 1}", player, games, tau=rng.choice([0.3, 0.5, 0.8, 1.2]))

out = ["# Test cases for every language, written by tools/make_cases.py. Don't edit by hand.",
       "# case <name> / player <rating> <rd> <volatility> / tau <tau> / max_rd <max rd>",
       "# game <opponent rating> <opponent rd> <score> <weight> (any number) / expect <rating> <rd> <volatility> / end",
       ""]
for name, p, games, tau, max_rd, q in cases:
    out.append(f"case {name}")
    out.append(f"player {p.rating!r} {p.rd!r} {p.volatility!r}")
    out.append(f"tau {tau!r}")
    out.append(f"max_rd {max_rd!r}")
    for g in games:
        out.append(f"game {g[0].rating!r} {g[0].rd!r} {float(g[1])!r} {float(g[2] if len(g) > 2 else 1.0)!r}")
    out.append(f"expect {q.rating!r} {q.rd!r} {q.volatility!r}")
    out.append("end")
path = os.path.join(os.path.dirname(__file__), "..", "tests", "cases.txt")
with open(path, "w") as fh:
    fh.write("\n".join(out) + "\n")
print(f"{len(cases)} cases written to tests/cases.txt")

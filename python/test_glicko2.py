"""Checks the Python version against Glickman's example and tests/cases.txt. Run: python3 python/test_glicko2.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from glicko2 import Player, rate  # noqa: E402

CASES = os.path.join(os.path.dirname(__file__), "..", "tests", "cases.txt")


def read_cases(path):
    cases, cur = [], None
    for line in open(path):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        key, _, rest = line.partition(" ")
        nums = [float(x) for x in rest.split()] if key not in ("case", "end") else []
        if key == "case":
            cur = {"name": rest, "games": []}
        elif key == "player":
            cur["player"] = Player(*nums)
        elif key == "tau":
            cur["tau"] = nums[0]
        elif key == "max_rd":
            cur["max_rd"] = nums[0]
        elif key == "game":
            cur["games"].append((Player(nums[0], nums[1]), nums[2], nums[3]))
        elif key == "expect":
            cur["expect"] = nums
        elif key == "end":
            cases.append(cur)
    return cases


def main():
    q = rate(Player(1500, 200, 0.06), [(Player(1400, 30), 1), (Player(1550, 100), 0), (Player(1700, 300), 0)])
    assert abs(q.rating - 1464.06) < 0.01, q
    assert abs(q.rd - 151.52) < 0.01 and abs(q.volatility - 0.05999) < 0.00001, q
    cases, bad = read_cases(CASES), 0
    for c in cases:
        q = rate(c["player"], c["games"], tau=c["tau"], max_rd=c["max_rd"])
        r, d, s = c["expect"]
        if abs(q.rating - r) > 1e-6 or abs(q.rd - d) > 1e-6 or abs(q.volatility - s) > 1e-9:
            bad += 1
            print(f"FAIL {c['name']}: got {q}, expected {r} {d} {s}")
    print(f"python: {len(cases) - bad} of {len(cases)} cases pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()

# MadLab Glicko-2 for Python

A dependency-free Python 3.8+ implementation of Mark Glickman's Glicko-2 rating
system. `rate` updates a player after a rating period and `expected_score` gives
the expected score against an opponent. Each player has a rating, a rating
deviation (uncertainty), and a volatility.

Install from the tagged source in a fresh virtual environment:

```sh
python -m pip install "git+https://github.com/MadLab/glicko2@v0.1.0#subdirectory=python"
```

The distribution is named `madlab-glicko2` and its import is `glicko2`. Use a
separate virtual environment if you also use another distribution that provides
the `glicko2` module.

```python
from glicko2 import Player, rate

before = Player(1500, 200)
after = rate(before, [(Player(1400, 30), 1), (Player(1550, 100), 0), (Player(1700, 300), 0)])
print(after)  # Player(rating=1464.05, rd=151.52, volatility=0.059996)
```

See [examples in other languages](https://github.com/MadLab/glicko2#use-it), the
[benchmark](https://github.com/MadLab/glicko2/blob/main/docs/benchmark.md), and
[Glickman's worked example](https://www.glicko.net/glicko/glicko2.pdf).

---

**Related projects** · [RaceRank](https://github.com/MadLab/RaceRank) · [RaceRank Lab](https://madlab.github.io/RaceRank-Lab/)

Python implementation by [Robert Gentel](https://madlab.com/is/robertgentel) with support from [MadLab](https://madlab.com).

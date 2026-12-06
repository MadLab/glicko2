# Reproduce the Glicko-2 worked example and benchmark an update

The benchmark checks [Mark Glickman's example](https://www.glicko.net/glicko/glicko2.pdf)
and then times 100,000 rating updates in JavaScript or Python. Every update uses
the same starting player and three opponents. The scripts warm up with 10,000
updates first. Both should print a rating of **1464.05**, a rating deviation of
**151.52**, and volatility of **0.059996**. The paper rounds intermediate values.

Run both from a clean directory using the tagged source:

```sh
npm init -y
npm install github:MadLab/glicko2#v0.1.0
curl -fsSLO https://raw.githubusercontent.com/MadLab/glicko2/v0.1.0/examples/benchmark.mjs
node benchmark.mjs
```

```sh
python3 -m venv .venv
.venv/bin/python -m pip install 'git+https://github.com/MadLab/glicko2@v0.1.0#subdirectory=python'
curl -fsSLO https://raw.githubusercontent.com/MadLab/glicko2/v0.1.0/examples/benchmark.py
.venv/bin/python benchmark.py
```

Throughput varies by machine and runtime. For a comparison, record the runtime,
CPU, and median of several runs on the same machine. The timing excludes network
and database work and covers one player and three games per update. The
[51 shared test cases](../tests/cases.txt) also check inactivity, individual game
weights, and expected scores.

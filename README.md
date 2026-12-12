# Glicko-2 rating system in 13 languages

A dependency-free Glicko-2 rating system library for matchmaking, player rankings, and leaderboards. Update a player's rating, rating deviation, and volatility after a rating period, and calculate their expected score against an opponent.

Use JavaScript with TypeScript declarations, Python, PHP, Go, Rust, Java, Ruby, C, C#, Swift, Kotlin, Dart, or Lua. Each implementation is checked against [Mark Glickman's worked example](https://www.glicko.net/glicko/glicko2.pdf) and the same 51 test cases.

**Glicko-1 is available for JavaScript and TypeScript** starting in v0.2.0. Import it from `@madlab/glicko2/glicko1`. [Glicko-1 installation and example](#glicko-1-in-javascript)

[Install and run an example](#use-it) · [Reproduce the JavaScript and Python benchmark](docs/benchmark.md) · [Explore racing benchmarks in RaceRank Lab](https://madlab.github.io/RaceRank-Lab/)

## Use it

Every language has the same three pieces: a **player** (rating, RD, volatility), **rate** (one rating period: a player and their games in, a new player out) and **expected score** (the chance of beating someone). Install it straight from this repository, or copy the one file into your project.

| Language | Install | Or copy |
|---|---|---|
| JavaScript, TypeScript | `npm install --save-exact github:MadLab/glicko2#v0.2.0` | [`js/glicko2.js`](js/glicko2.js) and its types, [`js/glicko2.d.ts`](js/glicko2.d.ts) |
| Python | `pip install "git+https://github.com/MadLab/glicko2@v0.1.0#subdirectory=python"` | [`python/glicko2.py`](python/glicko2.py) |
| PHP | `composer config repositories.glicko2 vcs https://github.com/MadLab/glicko2`<br>`composer require madlab/glicko2:dev-main` | [`php/src/Glicko2.php`](php/src/Glicko2.php) |
| Go | `go get github.com/MadLab/glicko2/go` | [`go/glicko2.go`](go/glicko2.go) |
| Rust | `cargo add madlab-glicko2 --git https://github.com/MadLab/glicko2` | [`rust/src/lib.rs`](rust/src/lib.rs) |
| Ruby | In your Gemfile: `gem "madlab-glicko2", git: "https://github.com/MadLab/glicko2", glob: "ruby/*.gemspec"` | [`ruby/lib/glicko2.rb`](ruby/lib/glicko2.rb) |
| Java | | [`java/src/com/madlab/glicko2/Glicko2.java`](java/src/com/madlab/glicko2/Glicko2.java) |
| C | | [`c/glicko2.h`](c/glicko2.h) and [`c/glicko2.c`](c/glicko2.c) |
| C# | | [`csharp/Glicko2.cs`](csharp/Glicko2.cs) |
| Swift | Swift Package Manager: `.package(url: "https://github.com/MadLab/glicko2", branch: "main")` | [`swift/Sources/Glicko2/Glicko2.swift`](swift/Sources/Glicko2/Glicko2.swift) |
| Kotlin | | [`kotlin/Glicko2.kt`](kotlin/Glicko2.kt) |
| Dart | In pubspec.yaml: `madlab_glicko2: {git: {url: https://github.com/MadLab/glicko2, path: dart}}` | [`dart/lib/glicko2.dart`](dart/lib/glicko2.dart) |
| Lua | | [`lua/glicko2.lua`](lua/glicko2.lua) |

Each sample below is Glickman's own example: a 1500 player (RD 200) beats a 1400, then loses to a 1550 and a 1700. The answer in every language is **1464.05, RD 151.52, volatility 0.05999** (the paper shows 1464.06, because it rounds along the way).

Use the [JavaScript and Python benchmark](https://github.com/MadLab/glicko2/blob/main/docs/benchmark.md) to check the worked result and time rating updates in your own environment.

<details open><summary><b>JavaScript</b></summary>

```js
import { Player, rate, expectedScore } from "@madlab/glicko2";

const me = new Player(1500, 200);
const after = rate(me, [
  {opponent: new Player(1400, 30), score: 1},
  {opponent: new Player(1550, 100), score: 0},
  {opponent: new Player(1700, 300), score: 0},
]);
console.log(after.rating, after.rd, after.volatility); // 1464.05 151.52 0.05999
console.log(expectedScore(me, new Player(1400, 30)));   // 0.639
```
</details>

<details><summary><b>Python</b></summary>

```python
from glicko2 import Player, rate, expected_score

me = Player(1500, 200)
after = rate(me, [(Player(1400, 30), 1), (Player(1550, 100), 0), (Player(1700, 300), 0)])
print(after)  # Player(rating=1464.05, rd=151.52, volatility=0.059996)
```
</details>

<details><summary><b>PHP</b></summary>

```php
use MadLab\Glicko2\{Glicko2, Player, Game};

$after = Glicko2::rate(new Player(1500, 200), [
    new Game(new Player(1400, 30), 1),
    new Game(new Player(1550, 100), 0),
    new Game(new Player(1700, 300), 0),
]);
echo $after->rating; // 1464.05
```
</details>

<details><summary><b>Go</b></summary>

```go
import glicko2 "github.com/MadLab/glicko2/go"

me := glicko2.Player{Rating: 1500, RD: 200, Volatility: 0.06}
after := glicko2.Rate(me, []glicko2.Game{
	{Opponent: glicko2.Player{Rating: 1400, RD: 30, Volatility: 0.06}, Score: 1, Weight: 1},
	{Opponent: glicko2.Player{Rating: 1550, RD: 100, Volatility: 0.06}, Score: 0, Weight: 1},
	{Opponent: glicko2.Player{Rating: 1700, RD: 300, Volatility: 0.06}, Score: 0, Weight: 1},
}, glicko2.DefaultOptions())
```
</details>

<details><summary><b>Rust</b></summary>

```rust
use glicko2::{rate, Game, Options, Player};

let p = |rating, rd| Player { rating, rd, volatility: 0.06 };
let after = rate(&p(1500.0, 200.0), &[
    Game { opponent: p(1400.0, 30.0), score: 1.0, weight: 1.0 },
    Game { opponent: p(1550.0, 100.0), score: 0.0, weight: 1.0 },
    Game { opponent: p(1700.0, 300.0), score: 0.0, weight: 1.0 },
], &Options::default());
```
</details>

<details><summary><b>Java</b></summary>

```java
import com.madlab.glicko2.Glicko2;
import com.madlab.glicko2.Glicko2.*;

Player after = Glicko2.rate(new Player(1500, 200), List.of(
    new Game(new Player(1400, 30), 1),
    new Game(new Player(1550, 100), 0),
    new Game(new Player(1700, 300), 0)));
```
</details>

<details><summary><b>Ruby</b></summary>

```ruby
require "glicko2"
include Glicko2

after = Glicko2.rate(Player.new(1500, 200), [
  Game.new(Player.new(1400, 30), 1),
  Game.new(Player.new(1550, 100), 0),
  Game.new(Player.new(1700, 300), 0),
])
```
</details>

<details><summary><b>C</b></summary>

```c
#include "glicko2.h"

glicko2_game games[] = {{{1400, 30, 0.06}, 1, 1}, {{1550, 100, 0.06}, 0, 1}, {{1700, 300, 0.06}, 0, 1}};
glicko2_player after = glicko2_rate((glicko2_player){1500, 200, 0.06}, games, 3, GLICKO2_DEFAULTS);
```
</details>

<details><summary><b>C#</b></summary>

```csharp
using MadLab.Glicko2;

var after = Glicko2.Rate(new Player(1500, 200), new[] {
    new Game(new Player(1400, 30), 1),
    new Game(new Player(1550, 100), 0),
    new Game(new Player(1700, 300), 0),
});
```
</details>

<details><summary><b>Swift</b></summary>

```swift
import Glicko2

let after = rate(Player(rating: 1500, rd: 200), games: [
    Game(opponent: Player(rating: 1400, rd: 30), score: 1),
    Game(opponent: Player(rating: 1550, rd: 100), score: 0),
    Game(opponent: Player(rating: 1700, rd: 300), score: 0),
])
```
</details>

<details><summary><b>Kotlin</b></summary>

```kotlin
import com.madlab.glicko2.*

val after = rate(Player(1500.0, 200.0), listOf(
    Game(Player(1400.0, 30.0), 1.0),
    Game(Player(1550.0, 100.0), 0.0),
    Game(Player(1700.0, 300.0), 0.0)))
```
</details>

<details><summary><b>Dart</b></summary>

```dart
import 'package:madlab_glicko2/glicko2.dart';

final after = rate(const Player(1500, 200), [
  const Game(Player(1400, 30), 1),
  const Game(Player(1550, 100), 0),
  const Game(Player(1700, 300), 0),
]);
```
</details>

<details><summary><b>Lua</b></summary>

```lua
local glicko2 = require("glicko2")
local P = glicko2.player

local after = glicko2.rate(P(1500, 200), {
  { opponent = P(1400, 30), score = 1 },
  { opponent = P(1550, 100), score = 0 },
  { opponent = P(1700, 300), score = 0 },
})
```
</details>

**Settings** (the same in every language): `tau`, how much volatility can change (0.5; Glickman suggests 0.3 to 1.2), `max_rd`, the most RD can grow to (350), and `epsilon`, how precisely volatility is found (0.000001).

**Tips:** rate everyone in a period from their ratings *before* the period, then save the new ones. A rating period is usually a week or a month, with several games each. A player with no games in a period still goes through `rate` with no games, so their RD grows.

---

## Glicko-2 in plain words

Every player has three numbers:

- **Rating:** how good they are. Everyone starts at 1500.
- **RD (rating deviation):** how sure we are of the rating. It starts at 350, shrinks as they play, and grows again when they stop.
- **Volatility:** how much their level jumps around. It starts at 0.06.

After a period of games, each player's numbers are updated together. Beating a strong player counts for more than beating a weak one, and a result against someone whose rating is unsure counts for less. Unlike Elo, a newcomer's rating moves fast and a veteran's moves slowly, because the system knows how sure it is of each.

<p align="center"><img src="docs/img/newcomer.svg" alt="A newcomer's rating over 30 weeks: it jumps at first, then settles near 1870 as the range of likely values narrows" width="760"></p>
<p align="center"><img src="docs/img/win-chance.svg" alt="The chance of winning by rating gap: an S-shaped curve, flatter when the opponent's rating is unsure" width="760"></p>
<p align="center"><img src="docs/img/time-away.svg" alt="RD growing over two years without games, faster for higher volatility" width="760"></p>

## The maths in full

This is the method exactly as published in Glickman's [*Example of the Glicko-2 system*](http://www.glicko.net/glicko/glicko2.pdf), which every file here follows step by step.

**Step 1. Starting values.** A new player has rating $r = 1500$, $RD = 350$ and volatility $\sigma = 0.06$. Choose the system constant $\tau$, which limits how fast volatility changes (0.3 to 1.2).

**Step 2. Convert to the Glicko-2 scale.**

$$\mu = \frac{r - 1500}{173.7178} \qquad \phi = \frac{RD}{173.7178}$$

For each opponent $j$ in the period, with $\mu_j$, $\phi_j$ and score $s_j$ (1 win, ½ draw, 0 loss):

**Step 3. The estimated variance from the games.**

$$g(\phi) = \frac{1}{\sqrt{1 + 3\phi^2/\pi^2}} \qquad E(\mu, \mu_j, \phi_j) = \frac{1}{1 + \exp\left(-g(\phi_j)(\mu - \mu_j)\right)}$$

$$v = \left[\sum_j g(\phi_j)^2 \  E_j \  (1 - E_j)\right]^{-1}$$

**Step 4. The estimated improvement.**

$$\Delta = v \sum_j g(\phi_j)\ (s_j - E_j)$$

**Step 5. The new volatility.** Let $a = \ln \sigma^2$ and

$$f(x) = \frac{e^x\left(\Delta^2 - \phi^2 - v - e^x\right)}{2\left(\phi^2 + v + e^x\right)^2} - \frac{x - a}{\tau^2}$$

Find the $x$ where $f(x) = 0$ by the Illinois method:

1. $A = a$. If $\Delta^2 > \phi^2 + v$, then $B = \ln(\Delta^2 - \phi^2 - v)$. Otherwise take $k = 1, 2, \ldots$ until $f(a - k\tau) \ge 0$ and set $B = a - k\tau$.
2. Let $f_A = f(A)$ and $f_B = f(B)$. While $|B - A| > \varepsilon$:
   - $C = A + (A - B)\ f_A / (f_B - f_A)$, and $f_C = f(C)$;
   - if $f_C f_B \le 0$, then $A = B$ and $f_A = f_B$; otherwise $f_A = f_A / 2$;
   - $B = C$ and $f_B = f_C$.
3. The new volatility is $\sigma' = e^{A/2}$.

**Step 6. Uncertainty grows for the time that passed.**

$$\phi^* = \sqrt{\phi^2 + \sigma'^2}$$

**Step 7. The new uncertainty and rating.**

$$\phi' = \frac{1}{\sqrt{1/\phi^{*2} + 1/v}} \qquad \mu' = \mu + \phi'^2 \sum_j g(\phi_j)\ (s_j - E_j)$$

A player with no games in the period keeps $\mu$ and $\sigma$, and only $\phi' = \sqrt{\phi^2 + \sigma^2}$.

**Step 8. Convert back.**

$$r' = 173.7178\ \mu' + 1500 \qquad RD' = 173.7178\ \phi'$$

The expected score that `expectedScore` gives is $E$ from step 3.

### Two small additions

Both are off by default, so the results are exactly the paper's.

- **Game weights.** Each game can carry a weight $w_j$ (1 by default), which multiplies its term in the sums of steps 3, 4 and 7. RaceRank uses it to count a race of many racers as a fair number of head-to-head games, and to give practice nights less weight.
- **A ceiling on RD.** $RD'$ never goes above `max_rd` (350 by default, the starting RD), so a player who has been away for years is never less certain than a newcomer.

---

## How the languages stay in step

[`tests/cases.txt`](tests/cases.txt) holds 51 cases: Glickman's example, edge cases (no games, a big upset, draws, weighted games, low and high tau) and 40 random ones. [`tools/make_cases.py`](tools/make_cases.py) writes them from the Python version, and every language's test reads the same file and must match to a millionth of a rating point. They all run on every push ([`.github/workflows/tests.yml`](.github/workflows/tests.yml)).

```bash
node js/test.mjs
python3 python/test_glicko2.py
php php/test.php
(cd go && go test ./...)
(cd rust && cargo test)
(cd java && javac -d out src/com/madlab/glicko2/Glicko2.java test/Glicko2Test.java && java -cp out Glicko2Test)
ruby ruby/test.rb
(cd c && cc -std=c99 -o test test.c glicko2.c -lm && ./test)
(cd csharp && dotnet run --project test)
swift run Glicko2Test tests/cases.txt
(cd kotlin && kotlinc Glicko2.kt Test.kt -include-runtime -d test.jar && java -jar test.jar)
(cd dart && dart run test/cases.dart)
(cd lua && lua test.lua)
```

The charts are drawn from the JavaScript version: `node tools/make_charts.mjs`.

## 🏁 Run a racing club? Get it its own rankings site: [RacingRank](https://racingrank.com)

### This library is the rating engine behind **[RacingRank](https://racingrank.com)**: rankings, championships, title races and season awards for your club, on a site of its own, with no code.

Paste your results, link your spreadsheet or import from your timing system, and RacingRank builds your club a full site:

- 🏆 a ranking for every class, updated after every race
- 📈 championship standings with each racer's chances of the title
- 🥇 season awards: champion, rookie of the year, most improved
- 👤 a page for every racer, with their history, best results and rivals
- ⚔️ head-to-head rivalries: who beats whom, and the odds next time
- 📲 images to share on WhatsApp, Instagram and Facebook after every race

RC cars, karting, car racing, drones, sim racing, running, cycling, rowing: any sport where people race. **At yourclub.racingrank.com**, or on your club's own domain. Try it free for 30 days.

## 👉 [**Get your club's site at racingrank.com**](https://racingrank.com)

---

## 📸 See it running: [RaceRank CR](https://racerankcr.com)

**[RaceRank CR](https://racerankcr.com)** ranks every RC car, sim racing and FPV drone racer in Costa Rica, with races back to 2005, using Glicko-2. *(The screenshots are translated from Spanish.)*

### [Top RC car racers →](https://racerankcr.com/automodelismo/rankings)
[![The overall RC car ranking on RaceRank CR: Alberto Zumbado, Gilberth Jimenez and Manfred Hauri lead](docs/img/overall-automodelismo.png)](https://racerankcr.com/automodelismo/rankings)
Leading now: [Alberto Zumbado](https://racerankcr.com/pilotos/alberto-zumbado), [Gilberth Jimenez](https://racerankcr.com/pilotos/gilberth-jimenez) and [Manfred Hauri](https://racerankcr.com/pilotos/manfred-hauri).

### [Top sim racers →](https://racerankcr.com/simracing/rankings)
[![The overall sim racing ranking on RaceRank CR: Francesco Biasiotto López, Manrique Valverde and Andrés Murillo Song lead](docs/img/overall-simracing.png)](https://racerankcr.com/simracing/rankings)
Leading now: [Francesco Biasiotto López](https://racerankcr.com/pilotos/francesco-biasiotto-lopez), [Manrique Valverde](https://racerankcr.com/pilotos/manrique-valverde) and [Andrés Murillo Song](https://racerankcr.com/pilotos/andres-murillo-song).

### [Top FPV drone racers →](https://racerankcr.com/fpv-racing/rankings)
[![The overall FPV drone ranking on RaceRank CR: Robert Gentel, Jose Quiñonez and Daniel Barrientos lead](docs/img/overall-fpv-racing.png)](https://racerankcr.com/fpv-racing/rankings)
Leading now: [Robert Gentel](https://racerankcr.com/pilotos/robert-gentel), [Jose Quiñonez](https://racerankcr.com/pilotos/jose-quinonez) and [Daniel Barrientos](https://racerankcr.com/pilotos/daniel-barrientos).

### Head-to-head rivalries, with the odds next time
<p align="center"><img src="docs/img/rivalry.svg" alt="A mockup of a rivalry page with made-up racers: 19 times ahead against 17, and a 61 % to 39 % chance if they raced today" width="760"></p>

### [**Visit RaceRank CR →**](https://racerankcr.com)

---

## 🧮 Want the racing maths without the site? [RaceRank](https://github.com/MadLab/RaceRank)

**[RaceRank](https://github.com/MadLab/RaceRank)** turns race results into rankings, championships, title forecasts and season awards, with every rule a setting. Open source, built on this library. **[Try it in your browser →](https://madlab.github.io/RaceRank/)**

RaceRank Lab compares RaceRank's Glicko-2 model with Elo and OpenSkill on the same races and shows how their predictions hold up. [Read the model comparison](https://github.com/MadLab/RaceRank-Lab/blob/main/reports/01-model-comparison.md)

## Glicko-1 in JavaScript

Version 0.2.0 of the JavaScript package exports the original Glicko model through `@madlab/glicko2/glicko1`. Each player has a rating and a rating deviation.

```js
import { Player, rate, expectedScore } from "@madlab/glicko2/glicko1";

const player = new Player(1500, 200);
const opponent = new Player(1400, 30);
const chance = expectedScore(player, opponent);
const updated = rate(player, [{opponent, score: 1}]);
```

Apply `idle(player, {c, periods})` to account for elapsed periods before calling `rate`. Choose `c` for the length of your rating period and the growth in uncertainty you want across that period. Supply each opponent's deviation as of the start of the period too.

Each game can supply a nonnegative `weight`. The default of 1 gives the published update. Fractional weights let a race contribute partially to the update. [Glickman’s original Glicko specification](https://www.glicko.net/glicko/glicko.pdf)

## Licence

Apache 2.0. See [`LICENSE`](LICENSE). Glicko-2 was created by [Mark Glickman](http://www.glicko.net/glicko.html), who placed the method in the public domain.

---

Made by [Robert Gentel](https://github.com/robertgentel) at [MadLab](https://madlab.com).

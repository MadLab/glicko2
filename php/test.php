<?php
// Checks the PHP version against Glickman's example and tests/cases.txt. Run: php php/test.php
require __DIR__ . '/src/Glicko2.php';
use MadLab\Glicko2\{Glicko2, Player, Game};

$q = Glicko2::rate(new Player(1500, 200, 0.06), [new Game(new Player(1400, 30), 1), new Game(new Player(1550, 100), 0), new Game(new Player(1700, 300), 0)]);
if (abs($q->rating - 1464.06) > 0.01 || abs($q->rd - 151.52) > 0.01 || abs($q->volatility - 0.05999) > 0.00001) { echo "paper example failed\n"; exit(1); }

$cases = []; $cur = null;
foreach (file(__DIR__ . '/../tests/cases.txt') as $line) {
    $line = trim($line);
    if ($line === '' || $line[0] === '#') continue;
    $parts = explode(' ', $line, 2); $key = $parts[0]; $rest = $parts[1] ?? '';
    $n = array_map('floatval', explode(' ', $rest));
    switch ($key) {
        case 'case': $cur = ['name' => $rest, 'games' => []]; break;
        case 'player': $cur['player'] = new Player($n[0], $n[1], $n[2]); break;
        case 'tau': $cur['tau'] = $n[0]; break;
        case 'max_rd': $cur['maxRd'] = $n[0]; break;
        case 'game': $cur['games'][] = new Game(new Player($n[0], $n[1]), $n[2], $n[3]); break;
        case 'expect': $cur['expect'] = $n; break;
        case 'end': $cases[] = $cur; break;
    }
}
$bad = 0;
foreach ($cases as $c) {
    $q = Glicko2::rate($c['player'], $c['games'], $c['tau'], $c['maxRd']);
    [$r, $d, $s] = $c['expect'];
    if (abs($q->rating - $r) > 1e-6 || abs($q->rd - $d) > 1e-6 || abs($q->volatility - $s) > 1e-9) { $bad++; echo "FAIL {$c['name']}\n"; }
}
echo "php: " . (count($cases) - $bad) . " of " . count($cases) . " cases pass\n";
exit($bad ? 1 : 0);

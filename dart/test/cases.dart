// Checks the Dart version against Glickman's example and tests/cases.txt. Run (in dart/): dart run test/cases.dart
import 'dart:io';
import '../lib/glicko2.dart';

void main(List<String> args) {
  final q = rate(const Player(1500, 200), [const Game(Player(1400, 30), 1), const Game(Player(1550, 100), 0), const Game(Player(1700, 300), 0)]);
  if ((q.rating - 1464.06).abs() > 0.01 || (q.rd - 151.52).abs() > 0.01 || (q.volatility - 0.05999).abs() > 0.00001) {
    print('paper example failed: $q');
    exit(1);
  }

  var total = 0, bad = 0, name = '', tau = 0.5, maxRd = 350.0;
  var player = const Player();
  var games = <Game>[];
  for (final raw in File(args.isNotEmpty ? args[0] : '../tests/cases.txt').readAsLinesSync()) {
    final line = raw.trim();
    if (line.isEmpty || line.startsWith('#')) continue;
    final i = line.indexOf(' ');
    final key = i < 0 ? line : line.substring(0, i), rest = i < 0 ? '' : line.substring(i + 1);
    final n = key == 'case' || rest.isEmpty ? <double>[] : rest.split(' ').map(double.parse).toList();
    switch (key) {
      case 'case':
        name = rest;
        games = <Game>[];
        tau = 0.5;
        maxRd = 350;
      case 'player':
        player = Player(n[0], n[1], n[2]);
      case 'tau':
        tau = n[0];
      case 'max_rd':
        maxRd = n[0];
      case 'game':
        games.add(Game(Player(n[0], n[1]), n[2], n[3]));
      case 'expect':
        total++;
        final r = rate(player, games, tau: tau, maxRd: maxRd);
        if ((r.rating - n[0]).abs() > 1e-6 || (r.rd - n[1]).abs() > 1e-6 || (r.volatility - n[2]).abs() > 1e-9) {
          bad++;
          print('FAIL $name: $r');
        }
    }
  }
  print('dart: ${total - bad} of $total cases pass');
  exit(bad > 0 ? 1 : 0);
}

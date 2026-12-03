// Checks the Swift version against Glickman's example and tests/cases.txt. Run (at the top of the repository): swift run Glicko2Test tests/cases.txt
import Foundation
import Glicko2

let q = rate(Player(rating: 1500, rd: 200), games: [
    Game(opponent: Player(rating: 1400, rd: 30), score: 1),
    Game(opponent: Player(rating: 1550, rd: 100), score: 0),
    Game(opponent: Player(rating: 1700, rd: 300), score: 0),
])
if abs(q.rating - 1464.06) > 0.01 || abs(q.rd - 151.52) > 0.01 || abs(q.volatility - 0.05999) > 0.00001 {
    print("paper example failed: \(q)"); exit(1)
}

let path = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "../tests/cases.txt"
guard let text = try? String(contentsOfFile: path, encoding: .utf8) else { print("can't read \(path)"); exit(1) }
var total = 0, bad = 0
var name = "", player = Player(), games: [Game] = [], tau = 0.5, maxRd = 350.0
for raw in text.split(separator: "\n", omittingEmptySubsequences: false) {
    let line = raw.trimmingCharacters(in: .whitespaces)
    if line.isEmpty || line.hasPrefix("#") { continue }
    let parts = line.split(separator: " ", maxSplits: 1).map(String.init)
    let key = parts[0], rest = parts.count > 1 ? parts[1] : ""
    let n = key == "case" ? [] : rest.split(separator: " ").compactMap { Double($0) }
    switch key {
    case "case": name = rest; games = []; tau = 0.5; maxRd = 350
    case "player": player = Player(rating: n[0], rd: n[1], volatility: n[2])
    case "tau": tau = n[0]
    case "max_rd": maxRd = n[0]
    case "game": games.append(Game(opponent: Player(rating: n[0], rd: n[1]), score: n[2], weight: n[3]))
    case "expect":
        total += 1
        let r = rate(player, games: games, tau: tau, maxRd: maxRd)
        if abs(r.rating - n[0]) > 1e-6 || abs(r.rd - n[1]) > 1e-6 || abs(r.volatility - n[2]) > 1e-9 {
            bad += 1; print("FAIL \(name): \(r)")
        }
    default: break
    }
}
print("swift: \(total - bad) of \(total) cases pass")
exit(bad > 0 ? 1 : 0)

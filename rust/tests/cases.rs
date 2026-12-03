// Checks the Rust version against Glickman's example and tests/cases.txt. Run: cargo test (in rust/)
use glicko2::{rate, Game, Options, Player};

fn p(rating: f64, rd: f64) -> Player {
    Player { rating, rd, volatility: 0.06 }
}

#[test]
fn paper_example() {
    let games = [Game { opponent: p(1400.0, 30.0), score: 1.0, weight: 1.0 }, Game { opponent: p(1550.0, 100.0), score: 0.0, weight: 1.0 }, Game { opponent: p(1700.0, 300.0), score: 0.0, weight: 1.0 }];
    let q = rate(&p(1500.0, 200.0), &games, &Options::default());
    assert!((q.rating - 1464.06).abs() < 0.01 && (q.rd - 151.52).abs() < 0.01 && (q.volatility - 0.05999).abs() < 0.00001, "{:?}", q);
}

#[test]
fn shared_cases() {
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../tests/cases.txt")).unwrap();
    let (mut total, mut bad) = (0, 0);
    let (mut name, mut player, mut games, mut opt) = (String::new(), Player::default(), Vec::new(), Options::default());
    let mut expect: Vec<f64> = Vec::new();
    for line in text.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with('#')) {
        let (key, rest) = line.split_once(' ').unwrap_or((line, ""));
        let n: Vec<f64> = if key == "case" { vec![] } else { rest.split_whitespace().map(|x| x.parse().unwrap()).collect() };
        match key {
            "case" => { name = rest.to_string(); games.clear(); opt = Options::default(); }
            "player" => player = Player { rating: n[0], rd: n[1], volatility: n[2] },
            "tau" => opt.tau = n[0],
            "max_rd" => opt.max_rd = n[0],
            "game" => games.push(Game { opponent: p(n[0], n[1]), score: n[2], weight: n[3] }),
            "expect" => expect = n,
            "end" => {
                total += 1;
                let q = rate(&player, &games, &opt);
                if (q.rating - expect[0]).abs() > 1e-6 || (q.rd - expect[1]).abs() > 1e-6 || (q.volatility - expect[2]).abs() > 1e-9 {
                    bad += 1;
                    println!("FAIL {}: {:?} expected {:?}", name, q, expect);
                }
            }
            _ => {}
        }
    }
    println!("rust: {} of {} cases pass", total - bad, total);
    assert_eq!(bad, 0);
}

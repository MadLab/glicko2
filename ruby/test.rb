# Checks the Ruby version against Glickman's example and tests/cases.txt. Run: ruby ruby/test.rb
require_relative "lib/glicko2"
include Glicko2

q = Glicko2.rate(Player.new(1500, 200), [Game.new(Player.new(1400, 30), 1), Game.new(Player.new(1550, 100), 0), Game.new(Player.new(1700, 300), 0)])
abort "paper example failed: #{q}" if (q.rating - 1464.06).abs > 0.01 || (q.rd - 151.52).abs > 0.01 || (q.volatility - 0.05999).abs > 0.00001

total = bad = 0
cur = nil
File.foreach(File.join(__dir__, "..", "tests", "cases.txt")) do |raw|
  line = raw.strip
  next if line.empty? || line.start_with?("#")
  key, rest = line.split(" ", 2)
  n = key == "case" || rest.nil? ? [] : rest.split.map(&:to_f)
  case key
  when "case" then cur = { name: rest, games: [], tau: 0.5, max_rd: 350.0 }
  when "player" then cur[:player] = Player.new(*n)
  when "tau" then cur[:tau] = n[0]
  when "max_rd" then cur[:max_rd] = n[0]
  when "game" then cur[:games] << Game.new(Player.new(n[0], n[1]), n[2], n[3])
  when "expect"
    total += 1
    r = Glicko2.rate(cur[:player], cur[:games], tau: cur[:tau], max_rd: cur[:max_rd])
    if (r.rating - n[0]).abs > 1e-6 || (r.rd - n[1]).abs > 1e-6 || (r.volatility - n[2]).abs > 1e-9
      bad += 1
      puts "FAIL #{cur[:name]}: #{r}"
    end
  end
end
puts "ruby: #{total - bad} of #{total} cases pass"
exit(bad.zero? ? 0 : 1)

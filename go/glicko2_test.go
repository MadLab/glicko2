package glicko2

import (
	"bufio"
	"math"
	"os"
	"strconv"
	"strings"
	"testing"
)

func TestPaperExample(t *testing.T) {
	q := Rate(Player{1500, 200, 0.06}, []Game{{Player{1400, 30, 0.06}, 1, 1}, {Player{1550, 100, 0.06}, 0, 1}, {Player{1700, 300, 0.06}, 0, 1}}, DefaultOptions())
	if math.Abs(q.Rating-1464.06) > 0.01 || math.Abs(q.RD-151.52) > 0.01 || math.Abs(q.Volatility-0.05999) > 0.00001 {
		t.Fatalf("paper example failed: %+v", q)
	}
}

type tcase struct {
	name   string
	player Player
	games  []Game
	opt    Options
	expect []float64
}

func TestCases(t *testing.T) {
	fh, err := os.Open("../tests/cases.txt")
	if err != nil {
		t.Fatal(err)
	}
	defer fh.Close()
	var cases []tcase
	var cur tcase
	sc := bufio.NewScanner(fh)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || line[0] == '#' {
			continue
		}
		key, rest, _ := strings.Cut(line, " ")
		var n []float64
		if key != "case" && key != "end" {
			for _, s := range strings.Fields(rest) {
				x, _ := strconv.ParseFloat(s, 64)
				n = append(n, x)
			}
		}
		switch key {
		case "case":
			cur = tcase{name: rest, opt: DefaultOptions()}
		case "player":
			cur.player = Player{n[0], n[1], n[2]}
		case "tau":
			cur.opt.Tau = n[0]
		case "max_rd":
			cur.opt.MaxRD = n[0]
		case "game":
			cur.games = append(cur.games, Game{Player{n[0], n[1], 0.06}, n[2], n[3]})
		case "expect":
			cur.expect = n
		case "end":
			cases = append(cases, cur)
		}
	}
	bad := 0
	for _, c := range cases {
		q := Rate(c.player, c.games, c.opt)
		if math.Abs(q.Rating-c.expect[0]) > 1e-6 || math.Abs(q.RD-c.expect[1]) > 1e-6 || math.Abs(q.Volatility-c.expect[2]) > 1e-9 {
			bad++
			t.Errorf("%s: got %+v, expected %v", c.name, q, c.expect)
		}
	}
	t.Logf("go: %d of %d cases pass", len(cases)-bad, len(cases))
}

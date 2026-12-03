// Package glicko2 is Glicko-2 ratings, exactly as published by Mark Glickman:
// http://www.glicko.net/glicko/glicko2.pdf
//
// One small file with no dependencies. By MadLab: https://github.com/MadLab/glicko2
package glicko2

import "math"

// Scale is Glicko-2's scale factor (400 / ln 10).
const Scale = 173.7178

// Player is a rating (1500 to start), its uncertainty (RD, 350 to start) and its volatility (0.06).
type Player struct {
	Rating, RD, Volatility float64
}

// NewPlayer returns a player with the standard starting values.
func NewPlayer() Player { return Player{1500, 350, 0.06} }

// Game is one game in a rating period. Score is 1 for a win, 0.5 for a draw and 0 for a loss.
// Weight lets a game count for more or less; 1 for every game is exactly the published method.
type Game struct {
	Opponent      Player
	Score, Weight float64
}

// Options are the system's settings. Default: Tau 0.5, MaxRD 350, Epsilon 1e-6.
type Options struct {
	Tau, MaxRD, Epsilon float64
}

// DefaultOptions returns the standard settings.
func DefaultOptions() Options { return Options{0.5, 350, 1e-6} }

func g(phi float64) float64 { return 1 / math.Sqrt(1+3*phi*phi/(math.Pi*math.Pi)) }
func e(mu, muJ, phiJ float64) float64 {
	return 1 / (1 + math.Exp(-g(phiJ)*(mu-muJ)))
}

// ExpectedScore is the expected score of p against opponent (0 to 1), as in step 3 of the paper.
func ExpectedScore(p, opponent Player) float64 {
	return e((p.Rating-1500)/Scale, (opponent.Rating-1500)/Scale, opponent.RD/Scale)
}

// Rate applies one rating period and returns the new player. Opponents are taken from before the
// period. With no games, only the uncertainty grows. RD never goes above opt.MaxRD.
func Rate(p Player, games []Game, opt Options) Player {
	mu, phi, sigma := (p.Rating-1500)/Scale, p.RD/Scale, p.Volatility
	maxPhi := opt.MaxRD / Scale
	if len(games) == 0 {
		return Player{p.Rating, math.Min(math.Sqrt(phi*phi+sigma*sigma), maxPhi) * Scale, sigma}
	}

	// Steps 3 and 4: the estimated variance v and the improvement delta
	var vInv, dSum float64
	for _, gm := range games {
		muJ, phiJ := (gm.Opponent.Rating-1500)/Scale, gm.Opponent.RD/Scale
		gj, ej := g(phiJ), e(mu, muJ, phiJ)
		vInv += gm.Weight * gj * gj * ej * (1 - ej)
		dSum += gm.Weight * gj * (gm.Score - ej)
	}
	v := 1 / vInv
	delta := v * dSum

	// Step 5: the new volatility, by the Illinois algorithm as in the paper
	a, phi2, tau, tau2 := math.Log(sigma*sigma), phi*phi, opt.Tau, opt.Tau*opt.Tau
	f := func(x float64) float64 {
		ex := math.Exp(x)
		d := phi2 + v + ex
		return ex*(delta*delta-phi2-v-ex)/(2*d*d) - (x-a)/tau2
	}
	A, B := a, 0.0
	if delta*delta > phi2+v {
		B = math.Log(delta*delta - phi2 - v)
	} else {
		k := 1.0
		for f(a-k*tau) < 0 {
			k++
		}
		B = a - k*tau
	}
	fA, fB := f(A), f(B)
	for math.Abs(B-A) > opt.Epsilon {
		C := A + (A-B)*fA/(fB-fA)
		fC := f(C)
		if fC*fB <= 0 {
			A, fA = B, fB
		} else {
			fA /= 2
		}
		B, fB = C, fC
	}
	sigmaNew := math.Exp(A / 2)

	// Steps 6 to 8: the new uncertainty and rating
	phiStar := math.Sqrt(phi2 + sigmaNew*sigmaNew)
	phiNew := 1 / math.Sqrt(1/(phiStar*phiStar)+1/v)
	muNew := mu + phiNew*phiNew*dSum
	return Player{muNew*Scale + 1500, math.Min(phiNew, maxPhi) * Scale, sigmaNew}
}

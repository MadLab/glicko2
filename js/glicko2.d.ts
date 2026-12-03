// Types for glicko2.js. Glicko-2 ratings, exactly as published by Mark Glickman. By MadLab: https://github.com/MadLab/glicko2

/** A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
export class Player {
  constructor(rating?: number, rd?: number, volatility?: number);
  rating: number;
  rd: number;
  volatility: number;
}

/** One game in a rating period. score is 1 for a win, 0.5 for a draw, 0 for a loss. weight is 1 if left out. */
export interface Game {
  opponent: { rating: number; rd: number };
  score: number;
  weight?: number;
}

/** The system's settings: tau 0.5, maxRd 350, epsilon 1e-6 unless given. */
export interface Options {
  tau?: number;
  maxRd?: number;
  epsilon?: number;
}

/** The expected score of player against opponent (0 to 1), as in step 3 of the paper. */
export function expectedScore(player: { rating: number }, opponent: { rating: number; rd: number }): number;

/** One rating period. Returns a new Player; player is not changed. */
export function rate(player: Player, games: Game[], options?: Options): Player;

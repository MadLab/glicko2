/** The original Glicko rating and its uncertainty. */
export class Player {
  constructor(rating?: number, rd?: number);
  rating: number;
  rd: number;
}

export interface Game {
  opponent: Player;
  score: number;
  weight?: number;
}

export interface Options {
  maxRd?: number;
}

export interface InactivityOptions extends Options {
  c: number;
  periods?: number;
}

export function expectedScore(player: {rating: number}, opponent: Player): number;
export function idle(player: Player, options: InactivityOptions): Player;
export function rate(player: Player, games: readonly Game[], options?: Options): Player;

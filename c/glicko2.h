/* Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
   One small file with no dependencies beyond the C maths library (link with -lm).
   By MadLab: https://github.com/MadLab/glicko2 */
#ifndef MADLAB_GLICKO2_H
#define MADLAB_GLICKO2_H

#include <stddef.h>

#define GLICKO2_SCALE 173.7178 /* Glicko-2's scale factor (400 / ln 10) */

/* A rating (1500 to start), its uncertainty (rd, 350 to start) and its volatility (0.06). */
typedef struct { double rating, rd, volatility; } glicko2_player;

/* One game in a rating period: score is 1 for a win, 0.5 for a draw, 0 for a loss.
   A weight of 1 for every game is exactly the published method. */
typedef struct { glicko2_player opponent; double score, weight; } glicko2_game;

/* The system's settings. Standard: tau 0.5, max_rd 350, epsilon 1e-6 (GLICKO2_DEFAULTS). */
typedef struct { double tau, max_rd, epsilon; } glicko2_options;
#define GLICKO2_DEFAULTS ((glicko2_options){0.5, 350.0, 1e-6})

/* The expected score of player against opponent (0 to 1), as in step 3 of the paper. */
double glicko2_expected_score(glicko2_player player, glicko2_player opponent);

/* One rating period. Opponents are taken from before the period. With no games (n == 0),
   only the uncertainty grows. rd never goes above opt.max_rd. */
glicko2_player glicko2_rate(glicko2_player player, const glicko2_game *games, size_t n, glicko2_options opt);

#endif

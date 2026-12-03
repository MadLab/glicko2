/* Glicko-2 ratings, exactly as published by Mark Glickman: http://www.glicko.net/glicko/glicko2.pdf
   By MadLab: https://github.com/MadLab/glicko2 */
#include "glicko2.h"
#include <math.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static double g(double phi) { return 1.0 / sqrt(1.0 + 3.0 * phi * phi / (M_PI * M_PI)); }
static double e(double mu, double mu_j, double phi_j) { return 1.0 / (1.0 + exp(-g(phi_j) * (mu - mu_j))); }

double glicko2_expected_score(glicko2_player player, glicko2_player opponent) {
    return e((player.rating - 1500.0) / GLICKO2_SCALE, (opponent.rating - 1500.0) / GLICKO2_SCALE, opponent.rd / GLICKO2_SCALE);
}

/* Step 5's function f(x) */
static double f(double x, double delta, double phi2, double v, double a, double tau2) {
    double ex = exp(x), d = phi2 + v + ex;
    return ex * (delta * delta - phi2 - v - ex) / (2.0 * d * d) - (x - a) / tau2;
}

glicko2_player glicko2_rate(glicko2_player player, const glicko2_game *games, size_t n, glicko2_options opt) {
    double mu = (player.rating - 1500.0) / GLICKO2_SCALE, phi = player.rd / GLICKO2_SCALE, sigma = player.volatility;
    double max_phi = opt.max_rd / GLICKO2_SCALE;
    if (n == 0) {
        glicko2_player q = {player.rating, fmin(sqrt(phi * phi + sigma * sigma), max_phi) * GLICKO2_SCALE, sigma};
        return q;
    }

    /* Steps 3 and 4: the estimated variance v and the improvement delta */
    double v_inv = 0.0, d_sum = 0.0;
    for (size_t i = 0; i < n; i++) {
        double mu_j = (games[i].opponent.rating - 1500.0) / GLICKO2_SCALE, phi_j = games[i].opponent.rd / GLICKO2_SCALE;
        double gj = g(phi_j), ej = e(mu, mu_j, phi_j);
        v_inv += games[i].weight * gj * gj * ej * (1.0 - ej);
        d_sum += games[i].weight * gj * (games[i].score - ej);
    }
    double v = 1.0 / v_inv, delta = v * d_sum;

    /* Step 5: the new volatility, by the Illinois algorithm as in the paper */
    double a = log(sigma * sigma), phi2 = phi * phi, tau = opt.tau, tau2 = tau * tau;
    double A = a, B;
    if (delta * delta > phi2 + v) {
        B = log(delta * delta - phi2 - v);
    } else {
        int k = 1;
        while (f(a - k * tau, delta, phi2, v, a, tau2) < 0) k++;
        B = a - k * tau;
    }
    double fA = f(A, delta, phi2, v, a, tau2), fB = f(B, delta, phi2, v, a, tau2);
    while (fabs(B - A) > opt.epsilon) {
        double C = A + (A - B) * fA / (fB - fA), fC = f(C, delta, phi2, v, a, tau2);
        if (fC * fB <= 0) { A = B; fA = fB; } else { fA /= 2.0; }
        B = C; fB = fC;
    }
    double sigma_new = exp(A / 2.0);

    /* Steps 6 to 8: the new uncertainty and rating */
    double phi_star = sqrt(phi2 + sigma_new * sigma_new);
    double phi_new = 1.0 / sqrt(1.0 / (phi_star * phi_star) + 1.0 / v);
    double mu_new = mu + phi_new * phi_new * d_sum;
    glicko2_player q = {mu_new * GLICKO2_SCALE + 1500.0, fmin(phi_new, max_phi) * GLICKO2_SCALE, sigma_new};
    return q;
}

/* Checks the C version against Glickman's example and tests/cases.txt.
   Run (in c/): cc -std=c99 -Wall -o test test.c glicko2.c -lm && ./test */
#include "glicko2.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char **argv) {
    glicko2_game paper[3] = {{{1400, 30, 0.06}, 1, 1}, {{1550, 100, 0.06}, 0, 1}, {{1700, 300, 0.06}, 0, 1}};
    glicko2_player q = glicko2_rate((glicko2_player){1500, 200, 0.06}, paper, 3, GLICKO2_DEFAULTS);
    if (fabs(q.rating - 1464.06) > 0.01 || fabs(q.rd - 151.52) > 0.01 || fabs(q.volatility - 0.05999) > 0.00001) {
        printf("paper example failed\n");
        return 1;
    }

    FILE *fh = fopen(argc > 1 ? argv[1] : "../tests/cases.txt", "r");
    if (!fh) { perror("cases.txt"); return 1; }
    char line[1024], name[512] = "";
    glicko2_game games[64];
    size_t n = 0;
    glicko2_player player = {1500, 350, 0.06};
    glicko2_options opt = GLICKO2_DEFAULTS;
    int total = 0, bad = 0;
    while (fgets(line, sizeof line, fh)) {
        double x[4] = {0};
        line[strcspn(line, "\r\n")] = 0;
        if (line[0] == 0 || line[0] == '#') continue;
        if (strncmp(line, "case ", 5) == 0) { snprintf(name, sizeof name, "%s", line + 5); n = 0; opt = GLICKO2_DEFAULTS; }
        else if (sscanf(line, "player %lf %lf %lf", &x[0], &x[1], &x[2]) == 3) { player = (glicko2_player){x[0], x[1], x[2]}; }
        else if (sscanf(line, "tau %lf", &x[0]) == 1) opt.tau = x[0];
        else if (sscanf(line, "max_rd %lf", &x[0]) == 1) opt.max_rd = x[0];
        else if (sscanf(line, "game %lf %lf %lf %lf", &x[0], &x[1], &x[2], &x[3]) == 4 && n < 64) {
            games[n++] = (glicko2_game){{x[0], x[1], 0.06}, x[2], x[3]};
        } else if (sscanf(line, "expect %lf %lf %lf", &x[0], &x[1], &x[2]) == 3) {
            total++;
            glicko2_player r = glicko2_rate(player, games, n, opt);
            if (fabs(r.rating - x[0]) > 1e-6 || fabs(r.rd - x[1]) > 1e-6 || fabs(r.volatility - x[2]) > 1e-9) {
                bad++;
                printf("FAIL %s: %.6f %.6f %.9f\n", name, r.rating, r.rd, r.volatility);
            }
        }
    }
    fclose(fh);
    printf("c: %d of %d cases pass\n", total - bad, total);
    return bad ? 1 : 0;
}

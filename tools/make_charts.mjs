// Draws the README's charts (docs/img/*.svg) with the JavaScript version. Run from the repository root: node tools/make_charts.mjs
import { writeFileSync } from "node:fs";
import { Player, rate, expectedScore } from "../js/glicko2.js";

const W = 760, H = 380, M = {l: 64, r: 150, t: 64, b: 52};
const LIGHT = ["#257de0", "#f47230", "#00b894"], DARK = ["#338ced", "#e76624", "#00a888"];
const style = `<style>
.bg{fill:#ffffff}.ink{fill:#191919}.sub{fill:#666666}.grid{stroke:#e7e7e7}.axis{stroke:#c2c2c2}
${LIGHT.map((c, i) => `.s${i}{stroke:${c}}.f${i}{fill:${c}}`).join("")}
@media (prefers-color-scheme: dark){.bg{fill:#191919}.ink{fill:#efefef}.sub{fill:#9c9c9c}.grid{stroke:#303030}.axis{stroke:#474747}
${DARK.map((c, i) => `.s${i}{stroke:${c}}.f${i}{fill:${c}}`).join("")}}
text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
</style>`;

function chart({file, title, subtitle, xs, ys, xLabel, yLabel, series, band, xTicks, yTicks, fmtX = String, fmtY = String}) {
  const pw = W - M.l - M.r, ph = H - M.t - M.b;
  const X = x => M.l + (x - xs[0]) / (xs[1] - xs[0]) * pw, Y = y => M.t + ph - (y - ys[0]) / (ys[1] - ys[0]) * ph;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${title}">${style}<rect class="bg" width="${W}" height="${H}" rx="12"/>`;
  s += `<text class="ink" x="${M.l - 40}" y="28" font-size="18" font-weight="600">${title}</text><text class="sub" x="${M.l - 40}" y="48" font-size="13">${subtitle}</text>`;
  for (const t of yTicks) s += `<line class="grid" x1="${M.l}" x2="${M.l + pw}" y1="${Y(t)}" y2="${Y(t)}" stroke-width="1"/><text class="sub" x="${M.l - 8}" y="${Y(t) + 4}" font-size="12" text-anchor="end">${fmtY(t)}</text>`;
  s += `<line class="axis" x1="${M.l}" x2="${M.l + pw}" y1="${M.t + ph}" y2="${M.t + ph}" stroke-width="1"/>`;
  for (const t of xTicks) s += `<text class="sub" x="${X(t)}" y="${M.t + ph + 18}" font-size="12" text-anchor="middle">${fmtX(t)}</text>`;
  s += `<text class="sub" x="${M.l + pw / 2}" y="${H - 10}" font-size="12" text-anchor="middle">${xLabel}</text>`;
  s += `<text class="sub" x="14" y="${M.t + ph / 2}" font-size="12" text-anchor="middle" transform="rotate(-90 14 ${M.t + ph / 2})">${yLabel}</text>`;
  if (band) {
    const top = band.map(([x, lo, hi]) => `${X(x)},${Y(hi)}`), bot = band.map(([x, lo]) => `${X(x)},${Y(lo)}`).reverse();
    s += `<polygon class="f0" fill-opacity="0.14" points="${[...top, ...bot].join(" ")}"/>`;
  }
  series.forEach((se, i) => {
    s += `<polyline class="s${i}" fill="none" stroke-width="2" stroke-linejoin="round" points="${se.points.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}"/>`;
    if (se.dots) for (const [x, y] of se.points) s += `<circle class="f${i}" cx="${X(x)}" cy="${Y(y)}" r="3.5" stroke="none"/>`;
    const [lx, ly] = se.points.at(-1);
    s += `<circle class="f${i}" cx="${X(lx) + 0}" cy="${Y(ly)}" r="4"/><text class="ink" x="${X(lx) + 10}" y="${Y(se.labelY ?? ly) + 4}" font-size="13">${se.label}</text>`;
  });
  writeFileSync(new URL(`../docs/img/${file}`, import.meta.url), s + "</svg>\n");
}

// 1. A newcomer finds their level: a player whose true level is 1850 races a mixed field every week.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TRUE = 1850; let p = new Player(); const line = [[0, p.rating]], band = [[0, p.rating - 2 * p.rd, p.rating + 2 * p.rd]];
for (let wk = 1; wk <= 30; wk++) {
  const games = [];
  for (let k = 0; k < 5; k++) {
    const opp = new Player(1350 + rnd() * 700, 60 + rnd() * 60);
    const chance = 1 / (1 + 10 ** ((opp.rating - TRUE) / 400));
    games.push({opponent: opp, score: rnd() < chance ? 1 : 0});
  }
  p = rate(p, games); line.push([wk, p.rating]); band.push([wk, p.rating - 2 * p.rd, p.rating + 2 * p.rd]);
}
chart({file: "newcomer.svg", title: "A newcomer finds their level", subtitle: "Rating each week, with the shaded range where the true level most likely is (rating ± 2 RD)",
  xs: [0, 30], ys: [700, 2300], xTicks: [0, 5, 10, 15, 20, 25, 30], yTicks: [800, 1200, 1600, 2000], xLabel: "Weeks (5 games a week)", yLabel: "Rating",
  series: [{label: `Rating: ${Math.round(p.rating)} ± ${Math.round(2 * p.rd)}`, points: line}], band});

// 2. The chance of winning against an opponent, by rating gap and by how sure we are of the opponent.
const gaps = []; for (let d = -600; d <= 600; d += 20) gaps.push(d);
const me = new Player(1500, 50);
chart({file: "win-chance.svg", title: "The chance of winning", subtitle: "Expected score against an opponent rated higher or lower, by how sure the opponent's rating is",
  xs: [-600, 600], ys: [0, 1], xTicks: [-600, -400, -200, 0, 200, 400, 600], yTicks: [0, 0.25, 0.5, 0.75, 1], xLabel: "Your rating minus the opponent's", yLabel: "Chance of winning",
  fmtX: x => (x > 0 ? "+" : "") + x, fmtY: y => `${Math.round(y * 100)} %`,
  series: [30, 150, 350].map((rd, i) => ({label: `Opponent's RD ${rd}`, labelY: [0.985, 0.93, 0.85][i], points: gaps.map(d => [d, expectedScore(me, new Player(1500 - d, rd))])}))});

// 3. Time away: with no games, a rating gets less certain every rating period.
const idle = vol => { let q = new Player(1700, 50, vol); const pts = [[0, q.rd]]; for (let wk = 1; wk <= 104; wk++) { q = rate(q, []); pts.push([wk, q.rd]); } return pts; };
chart({file: "time-away.svg", title: "Time away makes a rating less certain", subtitle: "RD of a settled player (RD 50) who stops playing, one rating period a week",
  xs: [0, 104], ys: [0, 200], xTicks: [0, 26, 52, 78, 104], yTicks: [0, 50, 100, 150, 200], xLabel: "Weeks without a game", yLabel: "RD (uncertainty)",
  series: [0.03, 0.06, 0.09].map(v => ({label: `Volatility ${v}`, points: idle(v)}))});
console.log("charts written to docs/img");

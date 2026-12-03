// Draws docs/img/rivalry.svg, a simple mockup of a rivalry page with made-up racers and the chance from expectedScore.
import { writeFileSync } from "node:fs";
import { Player, expectedScore } from "../js/glicko2.js";

const a = {name: "Greta Holm", p: new Player(1812, 55), ahead: 19, streak: 5, last10: 6};
const b = {name: "Iris Calder", p: new Player(1734, 70), ahead: 17, streak: 4, last10: 4};
const chance = Math.round(expectedScore(a.p, b.p) * 100);
const W = 760, H = 420, barX = 120, barW = 520, split = barX + barW * chance / 100;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Mockup of a rivalry page: ${a.name} vs ${b.name}, ${chance} % to ${100 - chance} %">
<style>.bg{fill:#ffffff}.card{fill:#f4f4f4}.ink{fill:#191919}.sub{fill:#666666}.line{stroke:#e0e0e0}.a{fill:#257de0}.b{fill:#f47230}
@media (prefers-color-scheme: dark){.bg{fill:#191919}.card{fill:#242424}.ink{fill:#efefef}.sub{fill:#9c9c9c}.line{stroke:#3a3a3a}.a{fill:#338ced}.b{fill:#e76624}}
text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}</style>
<rect class="bg" width="${W}" height="${H}" rx="12"/>
<text class="ink" x="${W / 2}" y="50" font-size="28" font-weight="700" text-anchor="middle">${a.name} vs ${b.name}</text>
<text class="sub" x="${W / 2}" y="76" font-size="14" text-anchor="middle">36 races together · since 2022</text>
<rect class="card" x="40" y="96" width="${W - 80}" height="296" rx="12"/>
<line class="line" x1="${W / 2}" x2="${W / 2}" y1="116" y2="250" stroke-width="1"/>
${[[a, "a", W / 2 - 30, "end"], [b, "b", W / 2 + 30, "start"]].map(([r, c, x, anchor]) => `
<text class="ink" x="${x}" y="140" font-size="18" font-weight="600" text-anchor="${anchor}">${r.name}</text>
<text class="${c}" x="${x}" y="200" font-size="54" font-weight="800" text-anchor="${anchor}">${r.ahead}</text>
<text class="sub" x="${x}" y="222" font-size="12" letter-spacing="1" text-anchor="${anchor}">TIMES AHEAD</text>
<text class="sub" x="${x}" y="244" font-size="13" text-anchor="${anchor}">best streak ${r.streak} · ${r.last10} of the last 10</text>`).join("")}
<text class="sub" x="${W / 2}" y="290" font-size="12" letter-spacing="1" text-anchor="middle">IF THEY RACED TODAY</text>
<text class="ink" x="${barX}" y="318" font-size="15" font-weight="600">${a.name.split(" ")[0]} ${chance} %</text>
<text class="ink" x="${barX + barW}" y="318" font-size="15" font-weight="600" text-anchor="end">${100 - chance} % ${b.name.split(" ")[0]}</text>
<rect class="a" x="${barX}" y="330" width="${split - barX - 1}" height="10" rx="5"/>
<rect class="b" x="${split + 1}" y="330" width="${barX + barW - split - 1}" height="10" rx="5"/>
<text class="sub" x="${W / 2}" y="372" font-size="13" text-anchor="middle">Rating ${Math.round(a.p.rating)} vs ${Math.round(b.p.rating)}: the chance is expectedScore() from this library</text>
</svg>
`;
writeFileSync(new URL("../docs/img/rivalry.svg", import.meta.url), svg);
console.log(`rivalry mockup: ${chance} %`);

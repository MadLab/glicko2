// Checks the C# version against Glickman's example and tests/cases.txt. Run (in csharp/): dotnet run --project test
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using MadLab.Glicko2;

var q = Glicko2.Rate(new Player(1500, 200), new[] { new Game(new Player(1400, 30), 1), new Game(new Player(1550, 100), 0), new Game(new Player(1700, 300), 0) });
if (Math.Abs(q.Rating - 1464.06) > 0.01 || Math.Abs(q.Rd - 151.52) > 0.01 || Math.Abs(q.Volatility - 0.05999) > 0.00001) { Console.WriteLine($"paper example failed: {q}"); return 1; }

int total = 0, bad = 0;
string name = ""; var player = new Player(); var games = new List<Game>(); double tau = 0.5, maxRd = 350;
foreach (var raw in File.ReadLines(args.Length > 0 ? args[0] : "../tests/cases.txt"))
{
    var line = raw.Trim();
    if (line.Length == 0 || line[0] == '#') continue;
    int i = line.IndexOf(' ');
    string key = i < 0 ? line : line[..i], rest = i < 0 ? "" : line[(i + 1)..];
    double[] n = key == "case" || rest.Length == 0 ? Array.Empty<double>() : rest.Split(' ').Select(x => double.Parse(x, CultureInfo.InvariantCulture)).ToArray();
    switch (key)
    {
        case "case": name = rest; games = new List<Game>(); tau = 0.5; maxRd = 350; break;
        case "player": player = new Player(n[0], n[1], n[2]); break;
        case "tau": tau = n[0]; break;
        case "max_rd": maxRd = n[0]; break;
        case "game": games.Add(new Game(new Player(n[0], n[1]), n[2], n[3])); break;
        case "expect":
            total++;
            var r = Glicko2.Rate(player, games, tau, maxRd);
            if (Math.Abs(r.Rating - n[0]) > 1e-6 || Math.Abs(r.Rd - n[1]) > 1e-6 || Math.Abs(r.Volatility - n[2]) > 1e-9) { bad++; Console.WriteLine($"FAIL {name}: {r}"); }
            break;
    }
}
Console.WriteLine($"csharp: {total - bad} of {total} cases pass");
return bad > 0 ? 1 : 0;

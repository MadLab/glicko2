// Checks the Java version against Glickman's example and tests/cases.txt.
// Run (in java/): javac -d out src/com/madlab/glicko2/Glicko2.java test/Glicko2Test.java && java -cp out Glicko2Test
import com.madlab.glicko2.Glicko2;
import com.madlab.glicko2.Glicko2.Game;
import com.madlab.glicko2.Glicko2.Player;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

public class Glicko2Test {
    public static void main(String[] args) throws Exception {
        Player q = Glicko2.rate(new Player(1500, 200), List.of(new Game(new Player(1400, 30), 1), new Game(new Player(1550, 100), 0), new Game(new Player(1700, 300), 0)));
        if (Math.abs(q.rating() - 1464.06) > 0.01 || Math.abs(q.rd() - 151.52) > 0.01 || Math.abs(q.volatility() - 0.05999) > 0.00001) throw new AssertionError("paper example failed: " + q);

        int total = 0, bad = 0;
        String name = ""; Player player = new Player(); List<Game> games = new ArrayList<>(); double tau = 0.5, maxRd = 350;
        for (String raw : Files.readAllLines(Path.of(args.length > 0 ? args[0] : "../tests/cases.txt"))) {
            String line = raw.trim();
            if (line.isEmpty() || line.startsWith("#")) continue;
            int i = line.indexOf(' ');
            String key = i < 0 ? line : line.substring(0, i), rest = i < 0 ? "" : line.substring(i + 1);
            double[] n = key.equals("case") || rest.isEmpty() ? new double[0] : java.util.Arrays.stream(rest.split(" ")).mapToDouble(Double::parseDouble).toArray();
            switch (key) {
                case "case" -> { name = rest; games = new ArrayList<>(); tau = 0.5; maxRd = 350; }
                case "player" -> player = new Player(n[0], n[1], n[2]);
                case "tau" -> tau = n[0];
                case "max_rd" -> maxRd = n[0];
                case "game" -> games.add(new Game(new Player(n[0], n[1]), n[2], n[3]));
                case "expect" -> {
                    total++;
                    Player r = Glicko2.rate(player, games, tau, maxRd, 1e-6);
                    if (Math.abs(r.rating() - n[0]) > 1e-6 || Math.abs(r.rd() - n[1]) > 1e-6 || Math.abs(r.volatility() - n[2]) > 1e-9) { bad++; System.out.println("FAIL " + name + ": " + r); }
                }
                default -> {}
            }
        }
        System.out.println("java: " + (total - bad) + " of " + total + " cases pass");
        if (bad > 0) System.exit(1);
    }
}

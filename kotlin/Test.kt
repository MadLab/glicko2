// Checks the Kotlin version against Glickman's example and tests/cases.txt.
// Run (in kotlin/): kotlinc Glicko2.kt Test.kt -include-runtime -d test.jar && java -jar test.jar
import com.madlab.glicko2.Game
import com.madlab.glicko2.Player
import com.madlab.glicko2.rate
import java.io.File
import kotlin.math.abs
import kotlin.system.exitProcess

fun main(args: Array<String>) {
    val q = rate(Player(1500.0, 200.0), listOf(Game(Player(1400.0, 30.0), 1.0), Game(Player(1550.0, 100.0), 0.0), Game(Player(1700.0, 300.0), 0.0)))
    if (abs(q.rating - 1464.06) > 0.01 || abs(q.rd - 151.52) > 0.01 || abs(q.volatility - 0.05999) > 0.00001) { println("paper example failed: $q"); exitProcess(1) }

    var total = 0
    var bad = 0
    var name = ""
    var player = Player()
    var games = mutableListOf<Game>()
    var tau = 0.5
    var maxRd = 350.0
    for (raw in File(args.getOrElse(0) { "../tests/cases.txt" }).readLines()) {
        val line = raw.trim()
        if (line.isEmpty() || line.startsWith("#")) continue
        val key = line.substringBefore(' ')
        val rest = if (' ' in line) line.substringAfter(' ') else ""
        val n = if (key == "case" || rest.isEmpty()) emptyList() else rest.split(' ').map { it.toDouble() }
        when (key) {
            "case" -> { name = rest; games = mutableListOf(); tau = 0.5; maxRd = 350.0 }
            "player" -> player = Player(n[0], n[1], n[2])
            "tau" -> tau = n[0]
            "max_rd" -> maxRd = n[0]
            "game" -> games.add(Game(Player(n[0], n[1]), n[2], n[3]))
            "expect" -> {
                total++
                val r = rate(player, games, tau, maxRd)
                if (abs(r.rating - n[0]) > 1e-6 || abs(r.rd - n[1]) > 1e-6 || abs(r.volatility - n[2]) > 1e-9) { bad++; println("FAIL $name: $r") }
            }
        }
    }
    println("kotlin: ${total - bad} of $total cases pass")
    exitProcess(if (bad > 0) 1 else 0)
}

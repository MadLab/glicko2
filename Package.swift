// swift-tools-version:5.7
// The Swift version lives in swift/. Swift packages must keep this file at the top of the repository.
import PackageDescription

let package = Package(
    name: "Glicko2",
    products: [.library(name: "Glicko2", targets: ["Glicko2"])],
    targets: [
        .target(name: "Glicko2", path: "swift/Sources/Glicko2"),
        .executableTarget(name: "Glicko2Test", dependencies: ["Glicko2"], path: "swift/Sources/Glicko2Test"),
    ]
)

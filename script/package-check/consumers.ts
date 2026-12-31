import { basename, join } from "node:path";
import { Console, Duration, Effect, FileSystem } from "effect";
import { freeDiskMebibytes } from "#package-check/adapters/freeDiskMebibytes.ts";
import { checkBins } from "#package-check/bins.ts";
import { type Consumer, checkConsumer, writeConsumer } from "#package-check/consumer.ts";
import { consumerWorkspace } from "#package-check/consumerWorkspace.ts";
import { command } from "#package-check/io.ts";
import { decodeVersions, type Package } from "#package-check/model.ts";
import { scenarios } from "#package-check/scenarios.ts";

const CONSUMERS_AT_ONCE = 4;

export const writeConsumers = Effect.fn("Packed.writeConsumers")(function* (root: string, packages: readonly Package[], temporary: string) {
	const fs = yield* FileSystem.FileSystem;
	const folder = yield* fs.makeTempDirectoryScoped({ directory: temporary, prefix: "consumers-" });
	const consumers = (yield* Effect.forEach(packages, (pkg) => consumersOf(root, pkg, folder))).flat();
	const written = yield* Effect.forEach(consumers, (consumer) =>
		Effect.map(writeConsumer(root, packages, consumer), (contents) => ({ consumer, contents })),
	);
	yield* fs.writeFileString(join(folder, "pnpm-workspace.yaml"), yield* consumerWorkspace(root, packages));
	return { folder, written };
});

export const checkConsumers = Effect.fn("Packed.checkConsumers")(function* (
	root: string,
	{ folder, written }: Effect.Success<ReturnType<typeof writeConsumers>>,
) {
	const catalog = decodeVersions(yield* command(root, "pnpm", ["config", "get", "catalog", "--json"]));
	const store = (yield* command(root, "pnpm", ["store", "path", "--silent"])).trim();
	function install(...only: readonly string[]) {
		const options = ["--recursive", "--loglevel=error", "--ignore-scripts", "--frozen-lockfile=false", "--store-dir", store];
		return command(folder, "pnpm", [...only, "install", ...options]);
	}
	// pnpm does not name the consumer that it cannot install, so a failed run installs them one by one until that one fails.
	yield* install().pipe(
		Effect.tapError(() => Effect.forEach(written, ({ consumer }) => install("--filter", `./${basename(consumer.directory)}`), { discard: true })),
	);
	yield* Effect.forEach(
		written,
		Effect.fnUntraced(function* ({ consumer, contents }) {
			const name = `${consumer.pkg.manifest.name}${consumer.scenario === undefined ? "" : " without optional peers"}`;
			yield* Console.log(`Checking packed ${name}`);
			const [duration] = yield* checkConsumer(consumer, contents, catalog).pipe(
				Effect.andThen(consumer.scenario === undefined ? checkBins(root, consumer.pkg, consumer.directory) : Effect.void),
				Effect.timed,
			);
			// Deleting the many small files from Node takes two to three times as long.
			yield* command(folder, "rm", ["-r", "--", consumer.directory]);
			yield* Console.log(`Passed packed ${name} (${Math.round(Duration.toMillis(duration))}ms, ${yield* freeDiskMebibytes(folder)} MiB free)`);
		}),
		{ concurrency: CONSUMERS_AT_ONCE, discard: true },
	);
});

const consumersOf = Effect.fn("Packed.consumersOf")(function* (root: string, pkg: Package, folder: string) {
	const directory = join(folder, pkg.manifest.name.replace(/^@.*\//u, ""));
	const minimal = (yield* scenarios(root, pkg)).map((scenario, index): Consumer => ({ directory: `${directory}-minimal-${index}`, pkg, scenario }));
	const consumers: Consumer[] = [{ directory, pkg }, ...minimal];
	const fs = yield* FileSystem.FileSystem;
	yield* Effect.forEach(consumers, (consumer) => fs.makeDirectory(consumer.directory), { discard: true });
	return consumers;
});

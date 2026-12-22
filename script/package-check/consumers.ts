import { Console, Duration, Effect, FileSystem } from "effect";
import { freeDiskMebibytes } from "#package-check/adapters/freeDiskMebibytes.ts";
import { checkBins } from "#package-check/bins.ts";
import { checkConsumer } from "#package-check/consumer.ts";
import { command } from "#package-check/io.ts";
import { decodeVersions, type Package } from "#package-check/model.ts";
import { scenarios } from "#package-check/scenarios.ts";

// Each check runs one process at a time beside this one, and a CI runner has four cores.
const CONSUMERS_AT_ONCE = 3;

export const checkConsumers = Effect.fn("Packed.checkConsumers")(function* (root: string, packages: readonly Package[], temporary: string) {
	const catalog = decodeVersions(yield* command(root, "pnpm", ["config", "get", "catalog", "--json"]));
	const store = (yield* command(root, "pnpm", ["store", "path", "--silent"])).trim();
	yield* Effect.forEach(
		packages,
		Effect.fnUntraced(function* (pkg) {
			yield* Console.log(`Checking packed ${pkg.manifest.name}`);
			const [duration] = yield* checkPackage(root, pkg, packages, catalog, temporary, store).pipe(
				Effect.timed,
				Effect.ensuring(logFreeDisk(temporary, pkg.manifest.name)),
			);
			yield* Console.log(`Passed packed ${pkg.manifest.name} (${Math.round(Duration.toMillis(duration))}ms)`);
		}),
		{ concurrency: CONSUMERS_AT_ONCE, discard: true },
	);
});

const checkPackage = Effect.fn("Packed.checkPackage")(function* (
	root: string,
	pkg: Package,
	packages: readonly Package[],
	catalog: Readonly<Record<string, string>>,
	temporary: string,
	store: string,
) {
	const fs = yield* FileSystem.FileSystem;
	const prefix = `${pkg.manifest.name.replace("/", "-")}-`;
	yield* Effect.gen(function* () {
		const consumer = yield* fs.makeTempDirectoryScoped({ directory: temporary, prefix });
		yield* checkConsumer(root, pkg, packages, catalog, consumer, store);
		yield* checkBins(root, pkg, consumer);
	}).pipe(Effect.scoped);
	for (const [index, scenario] of (yield* scenarios(root, pkg)).entries()) {
		yield* Effect.gen(function* () {
			const consumer = yield* fs.makeTempDirectoryScoped({ directory: temporary, prefix: `${prefix}${index}-` });
			yield* checkConsumer(root, pkg, packages, catalog, consumer, store, scenario);
		}).pipe(Effect.scoped);
	}
});

const logFreeDisk = Effect.fn("Packed.logFreeDisk")(function* (temporary: string, name: string) {
	yield* Console.log(`Free disk after packed ${name}: ${yield* freeDiskMebibytes(temporary)} MiB`);
});

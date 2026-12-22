import { Clock, Effect, FileSystem, Path } from "effect";
import { command } from "#package-check/io.ts";
import { requireStoriesRan } from "#starter-published/requireStoriesRan.ts";

export const checkAdoption = Effect.fn("Published.checkAdoption")(function* (root: string, app: string, database: string) {
	const started = yield* Clock.currentTimeMillis;
	const path = yield* Path.Path;
	const fs = yield* FileSystem.FileSystem;
	const fixtures = path.join(root, "script/starter-published/adoption");
	const features = (yield* fs.readDirectory(fixtures)).toSorted();
	const hostPath = path.join(app, "src/server/applicationHost.ts");
	let host = yield* fs.readFileString(hostPath);
	for (const [index, feature] of features.entries()) {
		const source = path.join(fixtures, feature);
		const name = `adoption${index}`;
		const target = path.join(app, "src/adoption", feature);
		for (const file of yield* fs.readDirectory(source, { recursive: true })) {
			if (!file.endsWith(".txt")) {
				continue;
			}
			const destination = path.join(target, file.slice(0, -4));
			yield* fs.makeDirectory(path.join(destination, ".."), { recursive: true });
			yield* fs.copyFile(path.join(source, file), destination);
		}
		host =
			`import { sample as ${name} } from "#adoption/${feature}/sample.ts";\n`
			+ host.replace(
				"routes: Layer.mergeAll(",
				`routes: Layer.mergeAll(${name}.routes(yield* SqlClient.SqlClient).pipe(Layer.provide(Layer.succeedContext(serviceContext))), `,
			);
	}
	yield* fs.writeFileString(hostPath, `import { SqlClient } from "effect/sql";\n${host}`);
	yield* command(app, "pnpm", ["run", "generate"]);
	yield* Effect.log(yield* command(app, "pnpm", ["run", "typecheck"]));
	yield* Effect.log(yield* command(app, "env", [`TEST_DATABASE_URL=${database}`, "pnpm", "run", "test", "src/adoption"]));
	yield* requireStoriesRan(path.join(app, "test-results/tests.junit.xml"), "Adoption stories must run against PostgreSQL without skips.");
	yield* Effect.log(
		`Packed starter adoption (${features.join(", ")}): ${((yield* Clock.currentTimeMillis) - started) / 1000}s added, including fixture wiring, typecheck and stories; no additional install.`,
	);
});

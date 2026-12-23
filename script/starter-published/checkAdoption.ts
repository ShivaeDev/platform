import { Clock, Effect, FileSystem, Path } from "effect";
import { command } from "#package-check/io.ts";
import { requireStoriesRan } from "#starter-published/requireStoriesRan.ts";

export const checkAdoption = Effect.fn("Published.checkAdoption")(function* (root: string, app: string, database: string) {
	const started = yield* Clock.currentTimeMillis;
	const path = yield* Path.Path;
	const fs = yield* FileSystem.FileSystem;
	const fixtures = path.join(root, "script/starter-published/adoption");
	const features = (yield* fs.readDirectory(fixtures)).toSorted();
	const webPath = path.join(app, "src/server/web.ts");
	let web = yield* fs.readFileString(webPath);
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
		web = `import { sample as ${name} } from "#adoption/${feature}/sample.ts";\n${web}`;
	}
	const samples = features.map((_, index) => `adoption${index}.routes`);
	web = web.replace("\t\troutes,\n", `\t\troutes: AdoptionLayer.mergeAll(${["routes", ...samples].join(", ")}),\n`);
	yield* fs.writeFileString(webPath, `import { Layer as AdoptionLayer } from "effect";\n${web}`);
	yield* command(app, "pnpm", ["run", "generate"]);
	yield* Effect.log(yield* command(app, "pnpm", ["run", "typecheck"]));
	yield* Effect.log(yield* command(app, "env", [`TEST_DATABASE_URL=${database}`, "pnpm", "run", "test", "src/adoption"]));
	yield* requireStoriesRan(path.join(app, "test-results/tests.junit.xml"), "Adoption stories must run against PostgreSQL without skips.");
	yield* Effect.log(
		`Packed starter adoption (${features.join(", ")}): ${((yield* Clock.currentTimeMillis) - started) / 1000}s added, including fixture wiring, typecheck and stories; no additional install.`,
	);
});

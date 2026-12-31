import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { words } from "#breakingChanges.ts";
import { readIfThere } from "#readIfThere.ts";

const SCOPE = "@shivaedev";

// Every word in the source of each installed framework package, to see which names a release took away.
export const packageWords = Effect.fn("CreateApp.packageWords")(function* (target: string) {
	const fs = yield* FileSystem.FileSystem;
	const scope = join(target, "node_modules", SCOPE);
	const packages = (yield* fs.exists(scope)) ? yield* fs.readDirectory(scope) : [];
	const found = yield* Effect.forEach(packages, (name) =>
		Effect.gen(function* () {
			const source = join(scope, name, "src");
			const files = (yield* fs.exists(source)) ? yield* fs.readDirectory(source, { recursive: true }) : [];
			const texts = yield* Effect.forEach(
				files.filter((file) => /\.tsx?$/u.test(file)),
				(file) => Effect.map(readIfThere(join(source, file)), (text) => `${file}\n${text}`),
			);
			return [`${SCOPE}/${name}`, new Set(words(texts.join("\n")))] as const;
		}),
	);
	return new Map(found);
});

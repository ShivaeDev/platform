import { Effect, FileSystem, Path, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { PARTS } from "#modules/chalk/shapes.ts";

// The file of this website that does what each part of the page talks about.
const FILES = {
	accounts: "src/server/AppAuth.ts",
	forms: "src/client/dressForm.ts",
	hero: "src/server/app.ts",
	jobs: "src/modules/chalk/server/jobs.ts",
	live: "src/modules/chalk/server/Shown.ts",
} as const;

export const Source = query("source", {
	payload: Schema.Struct({ part: Schema.Literals(PARTS) }),
	readPolicy: () => Effect.succeed(true),
	reads: () => [],
	*run({ part }) {
		const path = yield* Path.Path;
		const file = FILES[part];
		const code = yield* (yield* FileSystem.FileSystem).readFileString(path.join(import.meta.dirname, "../../../..", file)).pipe(Effect.orDie);
		return { code, file };
	},
});

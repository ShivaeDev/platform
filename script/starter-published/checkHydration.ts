import { Effect, FileSystem, Path } from "effect";
import { command, requireThat } from "#package-check/io.ts";
import { phase } from "#starter-published/phase.ts";

// The browser check runs only here, in platform CI: generated apps keep browser tests out of their own CI, as browser-check asks.
export const checkHydration = Effect.fn("Published.checkHydration")(function* (cwd: string, database: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const fixtures = yield* path.fromFileUrl(new URL("./fixtures/", import.meta.url));
	const spec = path.join(cwd, "src/hydration.spec.ts");
	yield* phase("build", command(cwd, "pnpm", ["run", "build"]));
	const output = yield* Effect.acquireUseRelease(
		fs.copyFile(path.join(fixtures, "hydration.spec.ts.txt"), spec),
		() => command(cwd, "env", ["NO_COLOR=1", `TEST_DATABASE_URL=${database}`, "pnpm", "run", "test", "src/hydration.spec.ts"]),
		() => fs.remove(spec).pipe(Effect.orDie),
	);
	yield* requireThat(
		/Tests\s+2 passed/u.test(output) && !/skipped/u.test(output),
		`Generated app: Chromium must hydrate both prerendered pages, and a skipped check proves nothing.\n${output}`,
	);
});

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
	const assets = path.join(cwd, "dist/assets");
	const stylesheets = (yield* fs.readDirectory(assets)).filter((name) => name.endsWith(".css"));
	const styles = (yield* Effect.forEach(stylesheets, (name) => fs.readFileString(path.join(assets, name)))).join("\n");
	yield* requireThat(
		styles.includes(".sm\\:table-header-group") && styles.includes(".wrap-break-word"),
		"Generated app: the built stylesheet must hold the classes of the admin package's tables (sm:table-header-group) and of the notes list (wrap-break-word); check the @source lines of src/client/main.css.",
	);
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

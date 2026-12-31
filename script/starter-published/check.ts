import { Effect, Fiber, Path } from "effect";
import { command } from "#package-check/io.ts";
import type { Package } from "#package-check/model.ts";
import { addResources } from "#starter-published/addResources.ts";
import { checkAdoption } from "#starter-published/checkAdoption.ts";
import { checkHydration } from "#starter-published/checkHydration.ts";
import { checkRerun, checkTooling } from "#starter-published/checkTooling.ts";
import { generateStarter } from "#starter-published/generate.ts";
import { phase } from "#starter-published/phase.ts";
import { upgradeStarter } from "#starter-published/upgrade.ts";

export const checkStarters = Effect.fn("Published.checkStarters")(function* (
	root: string,
	temporary: string,
	packages: readonly Package[],
	database: string,
	variants: readonly boolean[] = [false, true],
) {
	const path = yield* Path.Path;
	const browser = yield* Effect.forkScoped(
		variants.includes(false)
			? command(root, "pnpm", ["--filter", "@shivaedev/browser-check", "exec", "playwright", "install", "chromium"])
			: Effect.void,
	);
	for (const minimal of variants) {
		const variant = minimal ? "minimal" : "full";
		const { folder, tarballs } = yield* phase(`${variant} generate and install`, generateStarter(root, temporary, packages, minimal));
		const app = path.join(temporary, folder);
		const createApp = path.join(temporary, minimal ? "generator-minimal" : "generator", "node_modules/.bin/create-app");
		if (minimal) {
			yield* phase("minimal resources", addResources(app, createApp));
		}
		const upgrade = yield* Effect.forkScoped(
			minimal ? Effect.void : phase("full upgrade total", upgradeStarter(root, temporary, app, createApp, tarballs)),
		);
		yield* phase(`${variant} app ci`, checkTooling(app, database));
		// What needs no notes module runs once, in the minimal app.
		if (minimal) {
			yield* phase("minimal fresh-process rerun", checkRerun(app));
			yield* phase("minimal adoption", checkAdoption(root, app, database));
		} else {
			yield* phase("full wait for Chromium", Fiber.join(browser));
			yield* phase("full prerendered hydration", checkHydration(app, database));
			yield* phase("full wait for the upgrade", Fiber.join(upgrade));
		}
		// A deploy image installs without development dependencies, so the generator is absent and prepare must not stop the install.
		yield* phase(`${variant} production install`, command(app, "pnpm", ["install", "--prod", "--frozen-lockfile"]));
	}
}, Effect.scoped);

import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";
import { databasesPrepared, generatedWithOwnDatabases, linkedPackageScripts } from "#test/traits.ts";

const RESOURCES = ["reading-lists", "class", "item"];

application.it(
	"resources generated in a minimal app typecheck, lint, migrate its development database and pass their PostgreSQL host stories",
	[linkedPackageScripts, generatedWithOwnDatabases("--no-git", "--minimal"), databasesPrepared],
	function* ({ addResource, lint, migrate, runResourceStories, typecheck }) {
		yield* outcomes(RESOURCES.map((name) => [name, () => addResource(name), "added"] as const));

		yield* outcomes([
			["TypeScript", () => typecheck(), "passed"],
			["lint", () => lint(), "passed"],
			["migrations", () => migrate(), "passed"],
			["generated PostgreSQL stories", () => runResourceStories(...RESOURCES), "passed"],
		]);
	},
	180_000,
);

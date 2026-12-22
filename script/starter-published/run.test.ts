import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, appHas } from "#starter-published/test-support/app.ts";

const WARNING = "[vitest-pool]: Timeout terminating forks worker for test files src/first.spec.ts.";

app.it(
	"the packed starter runs the app's own ready script in the app with the PostgreSQL URL, and fails with it",
	[
		appHas("the app's ready script records how it was started and fails", {
			"ready.js":
				'import { writeFileSync } from "node:fs";\nimport { query } from "@shivaedev/contract/operation.ts";\nwriteFileSync("ready.txt", [process.cwd(), process.env.TEST_DATABASE_URL, query].join("\\n"));\nprocess.exit(1);\n',
		}),
	],
	function* ({ database, directory, reads, runsReady }) {
		yield* outcomes([
			["check", () => runsReady(), expect.stringContaining("Generated app: pnpm run ready failed (exit 1)")],
			["how ready started", () => reads("ready.txt"), `${directory}\n${database}\n42`],
		]);
	},
);

app.it(
	"an app whose tests pass but leave Vitest workers behind fails the packed starter, which repeats the warnings from both streams",
	[
		appHas("the app's ready script passes and warns about its workers", {
			"ready.js": `process.stdout.write("${WARNING} (stdout)\\n");\nprocess.stderr.write("${WARNING} (stderr)\\n");\n`,
		}),
	],
	function* ({ directory, runsReady }) {
		expect(yield* runsReady()).toBe(`Generated app in ${directory}: Vitest workers did not exit cleanly:\n${WARNING} (stdout)\n${WARNING} (stderr)`);
	},
);

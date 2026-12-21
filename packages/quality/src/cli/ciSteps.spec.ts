import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

type Script = "build" | "lint" | "test" | "typecheck";

// Each script records its name, so a story reads which steps ran and in what order.
function application(failing: Partial<Record<Script, number>>) {
	const names: readonly Script[] = ["lint", "typecheck", "build", "test"];
	const scripts = Object.fromEntries(names.map((name) => [name, `echo ${name} >> steps.txt && exit ${failing[name] ?? 0}`]));
	return { content: JSON.stringify({ name: "app", private: true, scripts }), path: "package.json" };
}

const EVERY_STEP = "lint\ntypecheck\nbuild\ntest\n";

repositoryStory.it(
	"quality ci runs typecheck, build and test after lint failed, then names both failed steps and rejects",
	[repositoryHas(application({ lint: 1, test: 3 }))],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["steps", () => reads("steps.txt"), EVERY_STEP],
			["summary", () => stderr(), "quality: ci failed 2 of 5 steps:\n  pnpm run lint (exit 1)\n  pnpm run test (exit 3)\n"],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality ci passes when every step passes",
	[repositoryHas(application({}))],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["steps", () => reads("steps.txt"), EVERY_STEP],
			["error output", () => stderr(), ""],
		]);
	},
	CLI_TIMEOUT,
);

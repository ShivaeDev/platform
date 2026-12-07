import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { vitestRun } from "#test/vitestRun.ts";

const names = ["fixture generator", "fixture Effect", "it.effect generator", "it.effect Effect", "it.live generator", "it.live Effect"];

for (const variant of ["default", "fails", "only", "runIf met", "skipIf"] as const) {
	vitestRun.it(
		`the ${variant} variant executes both body forms on fixture, effect and live testers`,
		[],
		function* ({ bodyOutcomes, lifecycle, runsVariant }) {
			yield* runsVariant(variant);

			yield* outcomes([
				["body outcomes", () => bodyOutcomes(), names.map((name) => ({ name, state: "passed" as const }))],
				[
					"executed bodies",
					() => lifecycle(),
					[
						"fixture ran its generator body",
						"fixture ran its Effect body",
						"it.effect ran its generator body",
						"it.effect ran its Effect body",
						"it.live ran its generator body",
						"it.live ran its Effect body",
					],
				],
			]);
		},
	);
}

for (const variant of ["skip", "skipIf(true)"] as const) {
	vitestRun.it(
		`the ${variant} variant skips both body forms on fixture, effect and live testers`,
		[],
		function* ({ bodyOutcomes, lifecycle, runsVariant }) {
			yield* runsVariant(variant);

			yield* outcomes([
				["body outcomes", () => bodyOutcomes(), names.map((name) => ({ name, state: "skipped" as const }))],
				["executed bodies", () => lifecycle(), []],
			]);
		},
	);
}

vitestRun.it(
	"an unmet runIf requirement skips both body forms on fixture, effect and live testers and names what each test needs",
	[],
	function* ({ bodyOutcomes, lifecycle, runsVariant, skipNotices }) {
		yield* runsVariant("runIf unmet");

		yield* outcomes([
			["body outcomes", () => bodyOutcomes(), names.map((name) => ({ name, state: "skipped" as const }))],
			["executed bodies", () => lifecycle(), []],
			["skip notices", () => skipNotices(), names.map((name) => `${name} skipped: set VARIANT_TEST_URL to run it`)],
		]);
	},
);

vitestRun.it("a met runIf requirement prints no skip notice", [], function* ({ runsVariant, skipNotices }) {
	yield* runsVariant("runIf met");

	yield* outcomes([["skip notices", () => skipNotices(), []]]);
});

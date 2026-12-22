import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { nonEffectFiles } from "#test/nonEffectFiles.ts";
import { qualityInstalled, repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { withMatchers } from "#testing/assertThat.ts";

const EFFECT_RULES = ["adapter-imports", "boundary", "failure-honesty", "service-ids", "service-parameters"];
const EFFECT_IN_BIOME = [
	"Ambient time",
	"Effect.fn takes",
	"whole body is Effect.gen",
	"A schema",
	"Schema.Struct field",
	"service's Layer",
	"A test body",
];
const DECLARED = "packages\\/game\\/src\\/(?:simulation|engine)\\/";

ruleStory.it(
	"code in a declared non-Effect folder owes nothing to Effect but keeps every other rule, and its neighbours and importers keep them all",
	[
		qualityInstalled(),
		effectResolves(),
		repositoryHas(
			...nonEffectFiles,
			config('{ nonEffectFolders: ["./packages/game/src/simulation/", "packages/game/src/engine"], sources: ["packages/game/src"] }'),
		),
	],
	function* ({ gate, gateOutcome, gateReports }) {
		yield* gate();

		yield* withMatchers((expect) =>
			outcomes([
				["gate", () => gateOutcome(), "rejected"],
				["Effect rules inside", () => gateReports("effect/"), expect.not.stringMatching(new RegExp(` {2}${DECLARED}`, "u"))],
				...EFFECT_RULES.map(
					(rule) => [`effect/${rule} outside`, () => gateReports("effect/"), expect.stringContaining(`error effect/${rule}`)] as const,
				),
				...["importer.ts", "ordinary/code.ts", "simulationExtra/code.ts"].map(
					(file) => [`Effect rules in ${file}`, () => gateReports("effect/"), expect.stringContaining(`packages/game/src/${file}`)] as const,
				),
				[
					"a service from inside, in its importer",
					() => gateReports("effect/service-parameters"),
					expect.stringContaining("packages/game/src/importer.ts"),
				],
				["comments inside", () => gateReports("comments/no-todo"), expect.stringContaining("packages/game/src/simulation/nested/code.ts")],
				["Biome inside", () => gateReports("biome/"), expect.stringContaining("packages/game/src/simulation/code.ts")],
				[
					"Biome's Effect plugins inside",
					() => gateReports("biome/"),
					expect.not.stringMatching(new RegExp(` {2}${DECLARED}[^\\n]+(?:${EFFECT_IN_BIOME.join("|")})`, "u")),
				],
				...EFFECT_IN_BIOME.map((message) => [`"${message}" outside`, () => gateReports("biome/"), expect.stringContaining(message)] as const),
			]),
		);
	},
	CLI_TIMEOUT,
);

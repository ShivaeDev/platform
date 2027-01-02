import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { newApplication } from "#test/generatorGivens.ts";
import { ADMIN_REGISTERS, FIRST_MODULES, TAGS_JOINS } from "#test/newApplication.ts";
import { project } from "#test/project.ts";

const SERVER = "src/generated/server/modules.ts";

project.it(
	"the server serves each new module once its folder holds its registration, in path order, and never one that a test kit made",
	[newApplication],
	function* ({ edits, generates, generatesAndCountsCompilers, generatesWithCheck, listed, writes }) {
		yield* outcomes([
			["generate before the first module", () => generates(), { files: { [SERVER]: "written" }, problems: [] }],
			["the server's list", () => listed(), []],
		]);

		yield* writes(FIRST_MODULES);
		yield* generates();
		yield* outcomes([
			[
				"the server's list",
				() => listed(),
				[
					"registration from #modules/archive/server/registration.ts",
					"draftsRegistration from #modules/drafts/server/registration.ts",
					"registration from #modules/labels/server/registration.ts",
					"usage from #server/usage.ts",
				],
			],
		]);

		yield* writes(TAGS_JOINS);
		yield* outcomes([
			[
				"generate --check after the tags module joined",
				() => generatesWithCheck(),
				{
					problems: [`${SERVER} is stale; run \`pnpm generate\``],
				},
			],
			["generate", () => generates(), { files: { [SERVER]: "written" }, problems: [] }],
			["generate again, with nothing changed", () => generatesAndCountsCompilers(), { compilers: 0 }],
		]);

		yield* edits("package.json", '"#*"', '"#labels/*": "./src/modules/labels/*",\n\t\t"#*"');
		yield* outcomes([
			[
				"generate --check after package.json gave the labels module an import name of its own",
				() => generatesWithCheck(),
				{
					problems: [`${SERVER} is stale; run \`pnpm generate\``],
				},
			],
			["generate", () => generates(), { files: { [SERVER]: "written" }, problems: [] }],
		]);

		yield* writes(ADMIN_REGISTERS);
		yield* outcomes([
			[
				"generate --check after a file that was there became a registration",
				() => generatesWithCheck(),
				{ problems: [`${SERVER} is stale; run \`pnpm generate\``] },
			],
		]);
	},
);

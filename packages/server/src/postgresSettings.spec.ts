import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { postgresSettings, refusedSetting } from "#test/postgres-settings/story.ts";

postgresSettings.it(
	"an app tries the PostgreSQL settings it declares only on Railway and never on the development server, and starts although one is refused",
	[refusedSetting],
	function* ({ liveSetting, refusals, starts }) {
		const live = `${yield* liveSetting("log_min_duration_sample")} ms`;

		yield* outcomes([
			["on a developer's machine", () => starts("elsewhere", "another server"), "started"],
			["on Railway against the development server", () => starts("on Railway", "the development server"), "started"],
			["the settings tried so far", () => refusals(), []],
			["on Railway", () => starts("on Railway", "another server"), "started"],
			[
				"the settings tried now",
				() => refusals(),
				[{ live, message: "Could not apply PostgreSQL setting", setting: "log_min_duration_sample", wanted: "-5" }],
			],
		]);
	},
);

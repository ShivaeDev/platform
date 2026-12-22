import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { callerSets, configAndGlobalSetupRecordEnvironment, DEFAULTS } from "#test/environment.ts";
import { passes, rerunStory } from "#test/kit.ts";

const CALLER = { "NODE_COMPILE_CACHE": "compiled", "NODE_ENV": "production", "TEST": "false", "VITEST": "false" };

rerunStory.it(
	"the config and the global setup see the environment of the Vitest CLI and the folder where Node keeps compiled code",
	[configAndGlobalSetupRecordEnvironment(), passes()],
	function* ({ environmentSeen, runExecutable }) {
		yield* runExecutable();

		yield* outcomes([
			["config", () => environmentSeen("config"), DEFAULTS],
			["global setup", () => environmentSeen("global setup"), DEFAULTS],
		]);
	},
);

rerunStory.it(
	"the config and the global setup see each value that the caller set",
	[callerSets(CALLER), configAndGlobalSetupRecordEnvironment(), passes()],
	function* ({ environmentSeen, runExecutable }) {
		yield* runExecutable();

		yield* outcomes([
			["config", () => environmentSeen("config"), CALLER],
			["global setup", () => environmentSeen("global setup"), CALLER],
		]);
	},
);

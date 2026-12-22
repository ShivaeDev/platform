import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { compilerStory } from "#test/compilerStory.ts";

const COMPILER_TIMEOUT = 120_000;

compilerStory.it(
	"a defined module that uses a service nobody provides does not compile, and one that lists the service for the web host compiles once the web options provide it",
	[],
	function* ({ compile, diagnostics }) {
		yield* compile();

		yield* outcomes([
			[
				"service a run yields",
				() => diagnostics("unprovidedService"),
				expect.stringContaining(`is not assignable to type 'OperationServicesNotProvided<"imports", "importTitle", NoteSource>'`),
			],
			[
				"service a read policy yields",
				() => diagnostics("unprovidedPolicyService"),
				expect.stringContaining(`is not assignable to type 'OperationServicesNotProvided<"owned", "title", Owners>'`),
			],
			["listed service the web options provide", () => diagnostics("applicationService"), ""],
			[
				"listed service the web options leave out",
				() => diagnostics("applicationServiceMissing"),
				expect.stringContaining("Type 'Grants' is not assignable to type 'never'"),
			],
		]);
	},
	COMPILER_TIMEOUT,
);

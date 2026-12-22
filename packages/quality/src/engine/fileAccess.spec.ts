import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { scanFileAccess } from "#test/scanFileAccess.ts";
import { withMatchers } from "#testing/assertThat.ts";

scanFileAccess.it(
	"a file that Quality may not read, or that is gone once it reads it, becomes a finding of the rule that needed it",
	[],
	function* ({ findingsWhenRefused }) {
		yield* withMatchers((expect) =>
			outcomes([
				[
					"a manifest nobody may read",
					() => findingsWhenRefused("package.json", "PermissionDenied"),
					[
						{
							file: "package.json",
							message: expect.stringMatching(/^cannot read <root>\/package\.json: .*PermissionDenied/u),
							rule: "manifests/valid",
						},
					],
				],
				[
					"a manifest that is gone",
					() => findingsWhenRefused("package.json", "NotFound"),
					[{ file: "package.json", message: "required input is missing: package.json", rule: "manifests/valid" }],
				],
				[
					"a file that another rule reads",
					() => findingsWhenRefused("biome.json", "PermissionDenied"),
					expect.arrayContaining([{ file: "biome.json", message: expect.stringContaining("cannot read"), rule: "suppressions/biome-overrides" }]),
				],
			]),
		);
	},
);

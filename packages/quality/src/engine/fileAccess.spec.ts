import { scanFileAccess, unavailableRead } from "#test/scanFileAccess.ts";
import { assertThat } from "#testing/assertThat.ts";

scanFileAccess.it(
	"an unreadable manifest becomes a manifests/valid finding",
	[unavailableRead("package.json", "PermissionDenied")],
	function* ({ checks, findings }) {
		yield* checks();

		yield* assertThat(yield* findings(), (actual, expect) =>
			actual.toEqual([
				{ file: "package.json", message: expect.stringMatching(/^cannot read <root>\/package\.json: .*PermissionDenied/u), rule: "manifests/valid" },
			]),
		);
	},
);

scanFileAccess.it(
	"a manifest removed after discovery becomes a manifests/valid finding",
	[unavailableRead("package.json", "NotFound")],
	function* ({ checks, findings }) {
		yield* checks();

		yield* assertThat(yield* findings(), (actual) =>
			actual.toEqual([{ file: "package.json", message: "required input is missing: package.json", rule: "manifests/valid" }]),
		);
	},
);

scanFileAccess.it(
	"a rule's PermissionDenied read failure becomes a finding under that rule",
	[unavailableRead("biome.json", "PermissionDenied")],
	function* ({ checks, findings }) {
		yield* checks();

		yield* assertThat(yield* findings(), (actual, expect) =>
			actual.toEqual(
				expect.arrayContaining([{ file: "biome.json", message: expect.stringContaining("cannot read"), rule: "suppressions/biome-overrides" }]),
			),
		);
	},
);

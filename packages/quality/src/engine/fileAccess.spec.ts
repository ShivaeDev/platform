import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { manifestReadPending, scanFileAccess, scanRunning, unavailableRead } from "#test/scanFileAccess.ts";
import { assertThat } from "#testing/assertThat.ts";

scanFileAccess.it(
	"interrupting a scan stops its pending manifest read without reading the next manifest",
	[manifestReadPending, scanRunning],
	function* ({ interrupts, manifestReads, pendingRead }) {
		yield* assertThat(yield* pendingRead(), (actual) => actual.toBe("pending"));

		yield* interrupts();

		yield* outcomes([
			["pending manifest read", () => pendingRead(), "stopped"],
			["manifest reads", () => manifestReads(), ["package.json"]],
		]);
	},
);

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

scanFileAccess.it("a normal scan keeps manifest sorting and Biome suppression findings", [], function* ({ checks, findings }) {
	yield* checks();

	yield* assertThat(yield* findings(), (actual, expect) =>
		actual.toEqual([
			{ file: "biome.json", message: expect.stringContaining('Weakens "format"'), rule: "suppressions/biome-overrides" },
			{ file: "package.json", message: "Keys are not in sort-package-json order. Run `quality fix`.", rule: "manifests/sorted" },
		]),
	);
});

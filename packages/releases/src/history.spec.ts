import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CORE } from "#test/fixture.ts";
import {
	changeset,
	changesetDeleted,
	changesetEdited,
	historyRewritten,
	mergingReleaseFromMain,
	onMain,
	pending,
	privateWithoutChangelog,
	released,
	unrelatedOriginMain,
	versionSet,
} from "#test/traits.ts";
import { workspace } from "#test/workspace.ts";

const historyNeedsBump = `refused: ${CORE}: CHANGELOG.md changes require a version bump; add .changeset/<name>.md and run releases apply.`;

workspace.it(
	"check accepts a release while the private @test/private has no changelog",
	[privateWithoutChangelog, pending(), released],
	function* ({ check }) {
		expect(yield* check()).toBe("valid");
	},
);

for (const withAnotherBranch of [false, true]) {
	workspace.it(
		`check accepts ${CORE}'s 0.2.4 release merged in from main while the merge of main${withAnotherBranch ? " and another branch" : ""} is uncommitted`,
		[mergingReleaseFromMain({ withAnotherBranch })],
		function* ({ check }) {
			expect(yield* check()).toBe("valid");
		},
	);
}

workspace.it(
	`check refuses an edit to ${CORE}'s released history without a version bump while main is merged in uncommitted`,
	[mergingReleaseFromMain({ withAnotherBranch: false }), historyRewritten(CORE)],
	function* ({ check }) {
		expect(yield* check()).toBe(historyNeedsBump);
	},
);

workspace.it(`check refuses an edit to ${CORE}'s released history without a version bump`, [historyRewritten(CORE)], function* ({ check }) {
	expect(yield* check()).toBe(historyNeedsBump);
});

workspace.it(`check refuses ${CORE}'s version bump to 0.2.4 outside a release`, [versionSet(CORE, "0.2.4")], function* ({ check }) {
	expect(yield* check()).toBe("refused: A release needs deleted pending changesets from the base; restore versions and run releases apply.");
});

for (const [description, change] of [
	["deleted", changesetDeleted("feature")],
	["edited into a Fixed patch", changesetEdited("feature", { [CORE]: "patch" }, "### Fixed\n\n- A fix.\n")],
] as const) {
	workspace.it(`check accepts main's pending feature.md ${description} outside a release`, [pending(), onMain, change], function* ({ check }) {
		expect(yield* check()).toBe("valid");
	});
}

workspace.it(
	"check accepts withdrawing main's pending feature.md while another changeset stays pending, and the plan releases only what stays",
	[pending(), changeset("later", { "@test/api": "patch" }, "### Fixed\n\n- `@test/api`: Fix API behavior.\n"), onMain, changesetDeleted("feature")],
	function* ({ check, plan }) {
		yield* outcomes([
			["check", () => check(), "valid"],
			["plan", () => plan(), ["@test/api: 0.5.0 -> 0.5.1 (patch)", "@test/optional: 1.0.0 -> 1.0.1 (patch)", "@test/peer: 1.0.0 -> 1.0.1 (patch)"]],
		]);
	},
);

workspace.it("check names a missing base and the fetch command", [], function* ({ check }) {
	expect(yield* check("missing-ref")).toBe(
		"refused: Cannot resolve changeset base missing-ref; run git fetch origin main or pass an existing base-ref with full history.",
	);
});

workspace.it("check refuses an origin/main without common history instead of checking local main", [unrelatedOriginMain], function* ({ check }) {
	expect(yield* check()).toBe(
		"refused: Cannot resolve changeset base origin/main; run git fetch origin main or pass an existing base-ref with full history.",
	);
});

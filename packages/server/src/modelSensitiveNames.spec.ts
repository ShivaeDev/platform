import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/defined-modules/hostTraits.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"a module operation's row reaches alice whole and its defect reaches her as an internal server error, while the row in its log, its exported span and its logged defect masks the fields the stored model marks sensitive or server-only",
	[collector],
	function* ({ auditMember, exportedMemberSpan, joinMember, loggedDefect, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");

		yield* outcomes([
			["shown member", () => showMember(1), { address: "1 Elm Street", id: 1, name: "alice" }],
			["logged member", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
			["exported span", () => exportedMemberSpan(), { address: "<redacted>", id: 1, name: "alice" }],
			["audit answer", () => auditMember(1), "failed with internal server error"],
			["logged audit defect", () => loggedDefect(), { member: { address: "<redacted>", id: 1, name: "alice" } }],
		]);
	},
);

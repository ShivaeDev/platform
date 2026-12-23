import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { noteOf, noteStatistics } from "#modules/notes/test-support/admin/statistics.ts";

noteStatistics.it(
	"an admin opens Note statistics from the admin menu and reads the counts over everyone's notes",
	[noteOf("alice", "Buy milk"), noteOf("bob", "Call the dentist")],
	function* ({ opensAs }) {
		const admin = yield* opensAs("admin", "/admin");

		yield* admin.click({ name: "Note statistics", role: "link" });
		yield* admin.settle();

		yield* outcomes([
			["page", admin.heading, "Note statistics"],
			["statistics", admin.statistics, ["Notes: 2", "Pending counts: 2", "Words: 0"]],
		]);
	},
);

noteStatistics.it(
	"a user who opens the address of Note statistics gets Page not found, and the server refuses to send the counts",
	[],
	function* ({ opensAs }) {
		const user = yield* opensAs("user", "/admin/notes");

		yield* outcomes([
			["page", user.heading, "Page not found"],
			["the server's answer", user.asksServerForStatistics, "failed with forbidden"],
		]);
	},
);

noteStatistics.it("above the notes, an admin has the link Administration and a user does not", [], function* ({ opensAs }) {
	const admin = yield* opensAs("admin", "/");
	const user = yield* opensAs("user", "/");

	yield* outcomes([
		["admin's links", () => admin.controlTexts("main header a"), ["Administration", "Your account"]],
		["user's links", () => user.controlTexts("main header a"), ["Your account"]],
	]);
});

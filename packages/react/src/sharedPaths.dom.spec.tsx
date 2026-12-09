import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

for (const viewer of [undefined, "alice"] as const) {
	sessionApps.it(
		`two routes that serve one path stop the app with an error that names each path, for ${viewer ?? "a signed-out visitor"}`,
		[openedAt("/notes", viewer, { site: "two modules that serve the same paths" })],
		function* ({ stopped }) {
			yield* outcomes([["stopped because", () => stopped(), "Two routes serve /notes, /admin/reports/{$reportId}; give each path one route."]]);
		},
	);
}

for (const [path, page] of [
	["/ledger", "Ledger index"],
	["/ledger/entries/7", "Ledger entry"],
] as const) {
	sessionApps.it(
		`a layout and its index page serve one path, so the app starts and shows ${page} at ${path}`,
		[openedAt(path, "alice", { site: "a ledger layout with an index page and an entry page" })],
		function* ({ heading, path: shownPath }) {
			yield* outcomes([
				["path", () => shownPath(), path],
				["heading", () => heading(), page],
			]);
		},
	);
}

sessionApps.it(
	"two layouts that each hold an index page still serve their paths twice, so the app stops",
	[openedAt("/ledger", "alice", { site: "two ledger modules that each serve a layout and its index page" })],
	function* ({ stopped }) {
		yield* outcomes([["stopped because", () => stopped(), "Two routes serve /ledger, /ledger/entries/$entryId; give each path one route."]]);
	},
);

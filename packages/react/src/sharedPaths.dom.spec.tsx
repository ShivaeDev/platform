import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

for (const viewer of [undefined, "alice"] as const) {
	sessionApps.it(
		`two routes that serve one path stop the app with an error that names each path, for ${viewer ?? "a signed-out visitor"}`,
		[openedAt("/notes", viewer, { site: "two modules that serve the same paths" })],
		function* ({ stopped }) {
			yield* outcomes([["stopped because", () => stopped(), "Two routes serve /notes, /admin/reports/$id; give each path one route."]]);
		},
	);
}

import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it(
	"a signed-in page first renders with the shell's data already loaded",
	[openedAt("/workspace", "alice", { site: "a shell that reads the workspace" })],
	function* ({ pageSaw, workspace }) {
		yield* outcomes([
			["shell", () => workspace(), "Acme workspace"],
			["what the page saw first", () => pageSaw(), "Acme workspace"],
		]);
	},
);

sessionApps.it(
	"a shell whose data fails to load shows the failure screen without the shell, and Retry loads the shell and the page",
	[openedAt("/workspace", "alice", { caught: "the shell's failed read", site: "a shell whose first workspace read fails" })],
	function* ({ failure, heading, pressRetry, shelled, workspace }) {
		yield* outcomes([
			["failure", () => failure(), ["The workspace store did not answer Retry"]],
			["in the shell", () => shelled(), false],
		]);

		yield* pressRetry();

		yield* outcomes([
			["heading", () => heading(), "Workspace page"],
			["shell", () => workspace(), "Acme workspace"],
		]);
	},
);

sessionApps.it(
	"a signed-in page that is not found renders inside the shell with its data",
	[openedAt("/nowhere", "alice", { routing: "its own not-found page", site: "a shell that reads the workspace" })],
	function* ({ shellHeading, workspace }) {
		yield* outcomes([
			["page in the shell", () => shellHeading(), "Page not found"],
			["shell", () => workspace(), "Acme workspace"],
		]);
	},
);

for (const path of ["/admin", "/admin/reports"]) {
	sessionApps.it(
		`a refused admin page renders the not-found page inside the shell with its data at ${path}`,
		[openedAt(path, "alice", { routing: "its own not-found page", site: "a shell that reads the workspace" })],
		function* ({ location, shellFirstWorkspace, shellHeading, workspace }) {
			yield* outcomes([
				["page in the shell", () => shellHeading(), "Page not found"],
				["shell", () => workspace(), "Acme workspace"],
				["workspace the shell first rendered", () => shellFirstWorkspace(), "Acme workspace"],
				["location", () => location(), path],
			]);
		},
	);
}

sessionApps.it(
	"a signed-out visitor's page reads no shell data",
	[openedAt("/workspace", undefined, { site: "a shell that reads the workspace" })],
	function* ({ heading, pageSaw }) {
		yield* outcomes([
			["heading", () => heading(), "Workspace page"],
			["what the page saw first", () => pageSaw(), "no shell data"],
		]);
	},
);

sessionApps.it(
	"two modules that declare the shell's data stop the app with an error that names both",
	[openedAt("/", "alice", { site: "two modules that declare the shell's data" })],
	function* ({ stopped }) {
		expect(yield* stopped()).toBe("the module of workspace and the module of counter each declare the shell's data; an app's shell reads one query.");
	},
);

sessionApps.it(
	"a notice host of the app's own in the shell, under SessionApp's notices host, stops the app with an error that says where the one host goes",
	[openedAt("/", "alice", { routing: "a notice host of its own in the shell" })],
	function* ({ stopped }) {
		expect(yield* stopped()).toBe(
			"A NoticeHost is mounted inside another NoticeHost; an app mounts one, as SessionApp's notices, which covers every page, so remove the one in the shell.",
		);
	},
);

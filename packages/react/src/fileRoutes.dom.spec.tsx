import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const FILES = { routing: "its file routes" } as const;

sessionApps.it(
	"a signed-out visitor at a signed-in file route goes to sign-in with the route to return to",
	[openedAt("/journal", undefined, FILES)],
	function* ({ heading, path, returnTo }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/journal"],
		]);
	},
);

sessionApps.it(
	"signing in from a file route's sign-in redirect lands back on that file route",
	[openedAt("/journal", undefined, FILES)],
	function* ({ heading, path, signIn }) {
		yield* signIn();

		yield* outcomes([
			["heading", () => heading(), "Journal"],
			["path", () => path(), "/journal"],
		]);
	},
);

sessionApps.it("a signed-in viewer opens a signed-in file route", [openedAt("/journal", "alice", FILES)], function* ({ heading }) {
	expect(yield* heading()).toBe("Journal");
});

sessionApps.it(
	"a viewer without a file route's permission is refused there",
	[openedAt("/ledger", "alice", { ...FILES, caught: "forbidden" })],
	function* ({ heading, path }) {
		yield* outcomes([
			["heading", () => heading(), "Refused"],
			["path", () => path(), "/ledger"],
		]);
	},
);

sessionApps.it(
	"a viewer with a file route's permission opens it",
	[openedAt("/ledger", "alice, who may read reports", FILES)],
	function* ({ heading }) {
		expect(yield* heading()).toBe("Ledger");
	},
);

sessionApps.it(
	"a signed-out visitor sees the marketing file route at / without the shell",
	[openedAt("/", undefined, FILES)],
	function* ({ heading, shelled }) {
		yield* outcomes([
			["heading", () => heading(), "Welcome to the file routes"],
			["shelled", () => shelled(), false],
		]);
	},
);

sessionApps.it(
	"a signed-in viewer at / sees the app's own home in place of the marketing file route",
	[openedAt("/", "alice", FILES)],
	function* ({ heading }) {
		expect(yield* heading()).toBe("Home");
	},
);

sessionApps.it("a module route is served beside the file routes", [openedAt("/notes", "alice", FILES)], function* ({ heading }) {
	expect(yield* heading()).toBe("Notes for alice");
});

sessionApps.it(
	"a signed-in file route renders inside the shell with the shell's data",
	[openedAt("/journal", "alice", { ...FILES, site: "a shell that reads the workspace" })],
	function* ({ shellHeading, workspace }) {
		yield* outcomes([
			["heading in the shell", () => shellHeading(), "Journal"],
			["shell", () => workspace(), "Acme workspace"],
		]);
	},
);

sessionApps.it("an unknown path renders the file root's not-found page", [openedAt("/nowhere", "alice", FILES)], function* ({ shellHeading }) {
	expect(yield* shellHeading()).toBe("Page not found");
});

sessionApps.it(
	"a file tree whose root sessionRoot did not make stops the app where it is built",
	[openedAt("/", undefined, { routing: "a file tree whose root sessionRoot did not make" })],
	function* ({ stopped }) {
		expect(yield* stopped()).toBe("The route tree's root was not made by sessionRoot; export `Route = sessionRoot({ ... })` from routes/__root.tsx.");
	},
);

sessionApps.it(
	"a file route on a path a module also serves stops the app where it is built",
	[openedAt("/", undefined, { routing: "a file tree that also serves the notes module's /notes" })],
	function* ({ stopped }) {
		expect(yield* stopped()).toBe("A file route and a module route both serve /notes; give each path one route.");
	},
);

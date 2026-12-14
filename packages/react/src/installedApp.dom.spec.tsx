import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bundledApp } from "#test/session-app/bundled.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const SITE = "a marketing home at / and an about page";

sessionApps.it(
	"an installed app opens on sign-in instead of the marketing home, with nothing to return to",
	[bundledApp, openedAt("/", undefined, { site: SITE })],
	function* ({ heading, path, returnTo }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "none"],
		]);
	},
);

sessionApps.it(
	"an installed app's other marketing pages stay open to a signed-out visitor",
	[bundledApp, openedAt("/about", undefined, { site: SITE })],
	function* ({ heading, path }) {
		yield* outcomes([
			["heading", () => heading(), "About"],
			["path", () => path(), "/about"],
		]);
	},
);

sessionApps.it(
	"a signed-in viewer of an installed app sees the app's own home at /",
	[bundledApp, openedAt("/", "alice", { site: SITE })],
	function* ({ heading }) {
		expect(yield* heading()).toBe("Home");
	},
);

sessionApps.it(
	"signing out of an installed app ends on sign-in, not on the marketing home",
	[bundledApp, openedAt("/notes", "alice", { site: SITE })],
	function* ({ heading, path, signOut, signOutSucceeds }) {
		yield* signOut();

		yield* signOutSucceeds();

		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
		]);
	},
);

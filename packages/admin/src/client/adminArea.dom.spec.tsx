import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adminAreas, openedAt } from "#test/adminArea.tsx";

for (const [viewer, path, heading] of [
	["alice, who may read jobs and users", "/admin/jobs", "Failed jobs"],
	["bob, who may read users", "/admin/users", "Every user"],
] as const) {
	adminAreas.it(
		`the admin index sends ${viewer} on to the first page they may open, ${path}`,
		[openedAt("/admin", viewer)],
		function* ({ heading: shown, location }) {
			yield* outcomes([
				["location", () => location(), path],
				["heading", () => shown(), heading],
			]);
		},
	);
}

adminAreas.it(
	"the admin index shows the app's not-found page to a viewer who may open no admin page",
	[openedAt("/admin", "carol, who may read neither")],
	function* ({ heading, location }) {
		yield* outcomes([
			["location", () => location(), "/admin"],
			["heading", () => heading(), "Page not found"],
		]);
	},
);

for (const path of ["/admin", "/admin/users", "/admin/jobs/7"]) {
	adminAreas.it(
		`a signed-out visitor to ${path} goes to sign-in with the page to return to`,
		[openedAt(path, "a signed-out visitor")],
		function* ({ location, returnTo }) {
			yield* outcomes([
				["location", () => location(), "/sign-in"],
				["return to", () => returnTo(), path],
			]);
		},
	);
}

for (const path of ["/admin/jobs", "/admin/jobs/7"]) {
	adminAreas.it(
		`a viewer without the jobs page's permission sees the app's not-found page at ${path}`,
		[openedAt(path, "bob, who may read users")],
		function* ({ heading, location }) {
			yield* outcomes([
				["location", () => location(), path],
				["heading", () => heading(), "Page not found"],
			]);
		},
	);
}

for (const [path, heading, title] of [
	["/admin/jobs", "Failed jobs", "Jobs"],
	["/admin/jobs/7", "One job", "Job"],
	["/admin/users", "Every user", "Users"],
] as const) {
	adminAreas.it(
		`the shell around ${path} carries the page's title, ${title}`,
		[openedAt(path, "alice, who may read jobs and users")],
		function* ({ heading: shown, title: shellTitle }) {
			yield* outcomes([
				["heading", () => shown(), heading],
				["shell title", () => shellTitle(), title],
			]);
		},
	);
}

for (const [viewer, path, pages] of [
	["alice, who may read jobs and users", "/admin/users", ["Jobs", "Users"]],
	["bob, who may read users", "/admin/users", ["Users"]],
] as const) {
	adminAreas.it(`the shell lists only the pages ${viewer} may open, in the app's order`, [openedAt(path, viewer)], function* ({ navigation }) {
		expect(yield* navigation()).toStrictEqual(pages);
	});
}

adminAreas.it(
	"the shell stays mounted while the viewer moves between admin pages",
	[openedAt("/admin/jobs", "alice, who may read jobs and users")],
	function* ({ follow, heading, shellReplaced }) {
		yield* follow("Users");

		yield* outcomes([
			["heading", () => heading(), "Every user"],
			["shell replaced", () => shellReplaced(), false],
		]);
	},
);

for (const [viewer, heading] of [
	["bob, who may read users", "Home with admin"],
	["carol, who may read neither", "Home without admin"],
] as const) {
	adminAreas.it(
		`the admin navigation outside the admin area tells ${viewer}'s home ${heading}`,
		[openedAt("/", viewer)],
		function* ({ heading: shown }) {
			expect(yield* shown()).toBe(heading);
		},
	);
}

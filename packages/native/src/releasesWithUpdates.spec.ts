import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostAnswersFeed, takesUpdates } from "#test/release/servedUpdates.ts";
import { builds, releases } from "#test/release/story.ts";

const DOWNLOADS = [
	"android.permission.ACCESS_NETWORK_STATE",
	"android.permission.FOREGROUND_SERVICE",
	"android.permission.RECEIVE_BOOT_COMPLETED",
	"android.permission.WAKE_LOCK",
];

releases.it(
	"an app whose host serves an update that it takes goes to its testers, also with the permissions that downloads bring",
	[takesUpdates("it takes"), builds("asks for what a download needs", { permissions: DOWNLOADS })],
	function* ({ releases: release }) {
		yield* outcomes([
			["Android", () => release("android"), expect.stringContaining("Google Play released build 8 (1.2.0)")],
			["iOS", () => release("ios"), expect.stringContaining("build 8 (1.2.0) of app.acme.notes")],
		]);
	},
);

const REFUSALS = [
	[
		"a build that its own declaration calls too old",
		takesUpdates("it takes", { declared: 9 }),
		/Release build 9 or a later one, or lower parts\.updates\.minimumBuild\.android in src\/nativeApp\.ts; build 8 would tell people at once/u,
	],
	[
		"a build that the served update calls too old",
		takesUpdates("needs a newer build", { needs: 9 }),
		/Deploy the site from this declaration; the update that https:\/\/notes\.acme\.app serves needs build 9/u,
	],
	[
		"a declared key that the served update is not signed with",
		takesUpdates("another key signed", { key: "another" }),
		/Deploy the site from this declaration, signed with the key that belongs to its publicKey/u,
	],
] as const;

for (const [what, given, message] of REFUSALS) {
	releases.it(`a release refuses ${what}`, [given], function* ({ builds: built, releases: release }) {
		yield* outcomes([
			["release", () => release("android"), expect.stringMatching(message)],
			["builds", () => built(), []],
		]);
	});
}

for (const [what, feed, message] of [
	[
		"has no update",
		{ release: null },
		/Set NATIVE_UPDATE_KEY for the build for production, run shivaedev-native updates build after the web build there, and deploy the site/u,
	],
	["does not serve updates", 404, /Deploy the site with nativeUpdates among its routes; https:\/\/notes\.acme\.app answered 404/u],
] as const) {
	releases.it(
		`a release of an app whose host ${what} is refused`,
		[takesUpdates("it takes"), hostAnswersFeed(what, feed)],
		function* ({ builds: built, releases: release }) {
			yield* outcomes([
				["release", () => release("android"), expect.stringMatching(message)],
				["builds", () => built(), []],
			]);
		},
	);
}

const OLD_PAGE = JSON.stringify({ appId: "app.acme.notes", plugins: {}, server: { hostname: "app.notes.acme.app" } });

releases.it(
	"a signed file whose page does not know when it was built is not uploaded",
	[takesUpdates("it takes"), builds("has no time of its page", { config: OLD_PAGE })],
	function* ({ releases: release }) {
		expect(yield* release("ios")).toMatch(/it does not know when its page was built/u);
	},
);

for (const [what, updater, named] of [
	["lets its plugin report to its maker", { statsUrl: undefined }, "statsUrl"],
	["lets its page point the plugin elsewhere", { allowModifyUrl: true }, "allowModifyUrl"],
	["lets its plugin install pages that no key sealed", { publicKey: undefined }, "publicKey"],
	["lets its plugin keep an address that a page set", { persistModifyUrl: true }, "persistModifyUrl"],
] as const) {
	releases.it(`a signed file that ${what} is not uploaded`, [takesUpdates("it takes"), builds(what, { updater })], function* ({ releases: release }) {
		expect(yield* release("android")).toContain(`its updater's plugin is set up otherwise in ${named}`);
	});
}

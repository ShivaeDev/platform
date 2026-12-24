import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { askingPhone } from "#feed/AskingPhone.ts";
import { NO_BUILD } from "#feed/capacitorShell.ts";
import { notes } from "#test/notes.ts";
import { builtByVite, declaresUpdates, pageShowsSigningKey, publishedUpdates } from "#test/published/story.ts";

publishedUpdates.it(
	"a host's build without git leaves the site and one signed update whose page never saw the key, and the host serves nothing else from its folder",
	[declaresUpdates(), builtByVite(), pageShowsSigningKey()],
	function* ({ archive, builtSiteFiles, feed, hostBuilds, hostStarts, status }) {
		expect(yield* hostBuilds()).toStrictEqual(["dist-updates/ holds the signed update, for Android from build 4 and for iOS from build 2"]);
		yield* hostStarts();

		const { cached, release } = yield* feed();
		expect(release).toMatchObject({ channel: "stable", minimumBuild: NO_BUILD, shell: { capacitor: 9, minimumBuild: { android: 4, ios: 2 } } });
		expect(cached).toBe("no-store");

		const { cached: kept, files, sha256 } = yield* archive();
		expect(sha256).toBe(release?.archive);
		expect(kept).toBe("public, max-age=31536000, immutable");
		expect(files.get("index.html")).toContain("<title>Notes</title>");
		expect(files.get("index.html")).toContain("maximum-scale=1");
		expect(files.get("index.html")).toContain(`<meta name="shivaedev-native-page" content="0.0.0+${release?.iat}-${release?.page}" />`);
		const page = [...files.values()].join("\n");
		expect(page).toContain("key: none");
		expect(page).not.toContain("PRIVATE KEY");

		yield* outcomes([
			["built site files", () => builtSiteFiles(), expect.arrayContaining(["index.html"])],
			["the record", () => status("/_platform/native-update/.shivaedev-native.json"), HttpStatus.fromLiteral("NotFound")],
			["a path out of the folder", () => status("/_platform/native-update/..%2f..%2fpackage.json"), HttpStatus.fromLiteral("NotFound")],
			["an archive that is not there", () => status(`/_platform/native-update/${"0".repeat(64)}.zip`), HttpStatus.fromLiteral("NotFound")],
		]);
	},
);

publishedUpdates.it(
	"building the same page again makes the same release, and a changed page gets a later one, also when this computer's clock says otherwise",
	[declaresUpdates()],
	function* ({ builds, changesPage, feed, hostStarts, lastReleaseMovesAhead }) {
		yield* builds();
		yield* hostStarts();
		const { release: first } = yield* feed();

		yield* builds();
		yield* hostStarts();
		expect((yield* feed()).release).toStrictEqual(first);

		const ahead = yield* lastReleaseMovesAhead(3600);
		yield* changesPage("Another page");
		yield* builds();
		yield* hostStarts();
		const { release: changed } = yield* feed();
		expect(changed?.page).not.toBe(first?.page);
		expect(changed?.archive).not.toBe(first?.archive);
		expect(changed?.iat).toBe(ahead + 1);
	},
);

publishedUpdates.it(
	"a build without the key succeeds and leaves no update that an earlier one made, which is an error only on the host that installed apps ask",
	[declaresUpdates()],
	function* ({ builds, feed, hostStarts, publishedFiles }) {
		yield* builds();

		expect(yield* builds("without a key")).toStrictEqual([
			"dist-updates/ holds no update, because NATIVE_UPDATE_KEY is not set. Only the build for production needs it",
		]);

		yield* outcomes([
			["errors of a preview", () => hostStarts("https://preview.example.com"), []],
			["errors of the app's own host", () => hostStarts(notes.app.origin), [expect.stringContaining("holds no signed update")]],
		]);
		yield* outcomes([
			["files", () => publishedFiles(), [".shivaedev-native.json"]],
			["feed", () => feed(), { cached: "no-store", release: undefined }],
		]);
	},
);

publishedUpdates.it(
	"a build with a key that does not belong to the declared one is refused",
	[declaresUpdates()],
	function* ({ builds, publishedFiles }) {
		yield* outcomes([
			[
				"build",
				() => builds("with another key"),
				expect.stringMatching(/^refused: NATIVE_UPDATE_KEY does not belong to the publicKey that src\/nativeApp\.ts declares/u),
			],
			["files", () => publishedFiles(), []],
		]);
	},
);

publishedUpdates.it("an app without updates builds none, and its host has no such route", [], function* ({ builds, hostStarts, status }) {
	expect(yield* builds()).toMatch(/^refused: src\/nativeApp\.ts declares no updates/u);

	yield* hostStarts();

	expect(yield* status("/_platform/native-update")).toBe(HttpStatus.fromLiteral("NotFound"));
});

publishedUpdates.it(
	"the host counts the phones that ask by their system, build and page, and nothing that no phone says",
	[declaresUpdates()],
	function* ({ hostStarts, phonesAsk }) {
		yield* hostStarts();
		const builtAt = Date.UTC(2026, 11, 24) / 1000;

		expect(
			yield* phonesAsk(
				askingPhone("android", 8, builtAt),
				askingPhone("ios", 5, builtAt),
				"system=android&build=eight&builtAt=today",
				"system=toaster&build=8&builtAt=1",
			),
		).toStrictEqual(["Android 8, page of 2026-12-24", "iPhone 5, page of 2026-12-24"]);
	},
);

publishedUpdates.it("updates keys writes the private key for its owner alone and prints only the public one", [], function* ({ makesKeys }) {
	const made = yield* makesKeys("../keys/update.pem");

	if (typeof made === "string") {
		return yield* Effect.die(new Error(made));
	}
	const secret = made.key.split("\n")[1] ?? "";
	expect(made.key).toContain("PRIVATE KEY");
	expect(made.mode).toBe("600");
	expect(made.publicKey).toMatch(/^MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA/u);
	expect(secret).not.toBe("");
	expect(made.printed.join("\n")).not.toContain(secret);
});

publishedUpdates.it("updates keys replaces no key that is there and writes none into the repository", [declaresUpdates()], function* ({ makesKeys }) {
	yield* outcomes([
		[
			"the place of a key",
			() => makesKeys("../keys/update.pem"),
			expect.stringMatching(/^refused: .*update\.pem exists, and this command replaces no key/u),
		],
		["a place in the repository", () => makesKeys("update.pem"), expect.stringMatching(/^refused: Choose a file outside the repository/u)],
	]);
});

publishedUpdates.it(
	"a store build and the host's update of the same page are the same page to a phone",
	[declaresUpdates()],
	function* ({ builds, embeddedPage, feed, hostStarts, syncs }) {
		yield* syncs();
		yield* builds();
		yield* hostStarts();

		const { release } = yield* feed();

		expect(yield* embeddedPage()).toBe(release?.page);
	},
);

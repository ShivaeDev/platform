import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { associated, notesHost } from "#test/notesHost.ts";

const ANDROID = "/.well-known/assetlinks.json";
const APPLE = "/.well-known/apple-app-site-association";
const SITE_STATEMENT = { relation: ["delegate_permission/common.get_login_creds"], target: { namespace: "web", site: "https://notes.example.com" } };

notesHost.it("lets the site and the Android app share saved logins and the app open none of the site's links", [associated()], function* ({ file }) {
	expect(yield* file(ANDROID)).toStrictEqual({
		json: [
			SITE_STATEMENT,
			{
				relation: ["delegate_permission/common.get_login_creds"],
				target: { namespace: "android_app", "package_name": "com.example.notes", "sha256_cert_fingerprints": [notes.certificate] },
			},
		],
		type: "application/json",
	});
});

notesHost.it("lets the iOS app use the site's saved logins and open none of its links", [associated()], function* ({ file }) {
	expect(yield* file(APPLE)).toStrictEqual({ json: { webcredentials: { apps: ["ABCDE12345.com.example.notes"] } }, type: "application/json" });
});

notesHost.it(
	"lets the Android app also open the site's links once the app declares some",
	[associated({ links: ["/join/*", "/reset-password"] })],
	function* ({ file }) {
		expect(yield* file(ANDROID)).toMatchObject({
			json: [SITE_STATEMENT, { relation: ["delegate_permission/common.get_login_creds", "delegate_permission/common.handle_all_urls"] }],
		});
	},
);

notesHost.it(
	"lets the iOS app also open exactly the links it declares",
	[associated({ links: ["/join/*", "/reset-password"] })],
	function* ({ file }) {
		expect(yield* file(APPLE)).toMatchObject({
			json: {
				applinks: { details: [{ "appIDs": ["ABCDE12345.com.example.notes"], components: [{ "/": "/join/*" }, { "/": "/reset-password" }] }] },
				webcredentials: { apps: ["ABCDE12345.com.example.notes"] },
			},
		});
	},
);

notesHost.it(
	"names no Android app while Play has not signed one, and still names the iOS app",
	[associated({ playCertificates: [] })],
	function* ({ file }) {
		yield* outcomes([
			["Android file", () => file(ANDROID), { json: [SITE_STATEMENT] }],
			["iOS file", () => file(APPLE), { json: { webcredentials: { apps: ["ABCDE12345.com.example.notes"] } } }],
		]);
	},
);

notesHost.it("serves neither file for an app without an association", [], function* ({ file }) {
	yield* outcomes([
		["Android file", () => file(ANDROID), "status 404"],
		["iOS file", () => file(APPLE), "status 404"],
	]);
});

notesHost.it("the host admits the app's pages on both systems and no other app's", [], function* ({ originAdmitted }) {
	yield* outcomes([
		["iOS app", () => originAdmitted("capacitor://app.notes.example.com"), true],
		["Android app", () => originAdmitted("https://app.notes.example.com"), true],
		["Capacitor's default iOS page", () => originAdmitted("capacitor://localhost"), false],
		["Capacitor's default Android page", () => originAdmitted("https://localhost"), false],
	]);
});

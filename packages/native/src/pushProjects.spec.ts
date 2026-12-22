import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { declared, partWithPlugin, phoneProjects } from "#test/phoneProjects.ts";
import { googleServices } from "#test/push/googleServices.ts";

const QUOTED = String.raw`Say "\(done)"`;
const WRITTEN = String.raw`"Say \"\\(done)\""`;

phoneProjects.it(
	"both phones draw the declared buttons as they are written, answer the app's own host and keep the key of an install to themselves",
	[
		partWithPlugin("push"),
		declared("names a button with quotes", {
			parts: {
				push: {
					actions: {
						usual: [
							{ id: "log", title: QUOTED },
							{ id: "other", opens: true, title: "Something else" },
						],
					},
					channel: "Reminders",
				},
			},
		}),
	],
	function* ({ android, ios, push, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"Android",
				() => android(),
				{
					classes: ["com.example.notes.PushService", "com.example.notes.PushAnswer"],
					keepsFromCloud: expect.arrayContaining(["sharedpref"]),
					keepsFromNextPhone: expect.arrayContaining(["sharedpref"]),
					permissions: ["android.permission.INTERNET", "android.permission.POST_NOTIFICATIONS"],
					pluginPermissions: [],
				},
			],
			[
				"iPhone",
				() => ios(),
				{
					entitlements: [
						["aps-environment", "$(APS_ENVIRONMENT)"],
						["keychain-access-groups", ["$(AppIdentifierPrefix)com.example.notes", "$(AppIdentifierPrefix)com.example.notes.push"]],
					],
				},
			],
			[
				"notifications",
				() => push(),
				{
					android: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: [`"log", ${WRITTEN}, false`, '"other", "Something else", true'],
						channel: ['"Reminders"'],
						// Under its collapse id or else its own, so a second delivery replaces the first.
						replaces: ['"k", id'],
						settings: googleServicesFor(notes.app.id),
					},
					ios: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: [`"log", title: ${WRITTEN}, options: []`, '"other", title: "Something else", options: [.foreground]'],
						environments: ["development", "production"],
						extensionGroups: ["$(AppIdentifierPrefix)com.example.notes.push"],
						extensionVersion: ["$(MARKETING_VERSION)", "$(CURRENT_PROJECT_VERSION)"],
						keyReadable: ["kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly"],
					},
				},
			],
		]);
	},
);

const REFUSED = [
	[
		"without Firebase's settings, with where they come from",
		googleServices("are not named", { unset: true }),
		/google-services\.json from Firebase console[\s\S]*set the variable GOOGLE_SERVICES_FILE/u,
	],
	[
		"with Firebase's settings inside the repository",
		googleServices("lie beside package.json", { inside: "google-services.json" }),
		/Move google-services\.json out of the repository/u,
	],
	[
		"with Firebase's settings that do not know the debug build, naming the missing app",
		googleServices("know only the app of the store", { text: googleServicesFor(notes.app.id, "com.example.other") }),
		/does not know com\.example\.notes\.debug\. Add an Android app/u,
	],
	[
		"with another file of Google's",
		googleServices("are the key of a service account", { text: '{"type":"service_account"}' }),
		/is no google-services\.json/u,
	],
] as const;

for (const [what, given, message] of REFUSED) {
	phoneProjects.it(`sync refuses the push part ${what}, and writes nothing`, [partWithPlugin("push"), given], function* (notesApp) {
		yield* notesApp.remembers();

		yield* outcomes([
			["sync", () => notesApp.syncs(), expect.stringMatching(message)],
			["changed files", () => notesApp.differences(), []],
		]);
	});
}

phoneProjects.it(
	"an iPhone's project alone needs no settings of Firebase, and leaves Android's unwritten",
	[partWithPlugin("push"), googleServices("are not named", { unset: true })],
	function* ({ filesBelow, syncs }) {
		yield* outcomes([
			["sync", () => syncs("ios"), ["ios/: written"]],
			["Android project", () => filesBelow("android"), []],
		]);
	},
);

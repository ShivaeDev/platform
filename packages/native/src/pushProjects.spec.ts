import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { declared, partWithPlugin, phoneProjects } from "#test/phoneProjects.ts";
import { googleServices } from "#test/push/googleServices.ts";

phoneProjects.it(
	"both phones draw the declared buttons and channel, and answer the app's own host",
	[partWithPlugin("push")],
	function* ({ push, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"projects",
				() => push(),
				{
					android: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: ['"log", "Log it", false', '"other", "Something else", true'],
						channel: ['"Reminders"'],
						settings: googleServicesFor(notes.app.id),
					},
					ios: {
						answersAt: ["https://notes.example.com/push/answer"],
						buttons: ['"log", title: "Log it", options: []', '"other", title: "Something else", options: [.foreground]'],
					},
				},
			],
		]);
	},
);

phoneProjects.it(
	"an iPhone's extension reads only the key's group, and has the version of the app it stands in",
	[partWithPlugin("push")],
	function* ({ push, syncs }) {
		yield* syncs("ios");

		yield* outcomes([
			[
				"projects",
				() => push(),
				{
					ios: {
						environments: ["development", "production"],
						extensionGroups: ["$(AppIdentifierPrefix)com.example.notes.push"],
						extensionVersion: ["$(MARKETING_VERSION)", "$(CURRENT_PROJECT_VERSION)"],
					},
				},
			],
		]);
	},
);

phoneProjects.it(
	"the key of an install stays on its phone: no backup and no transfer takes it, and an iPhone reads it while locked",
	[partWithPlugin("push")],
	function* ({ android, push, syncs }) {
		yield* syncs();

		yield* outcomes([
			[
				"Android",
				() => android(),
				{ keepsFromCloud: expect.arrayContaining(["sharedpref"]), keepsFromNextPhone: expect.arrayContaining(["sharedpref"]) },
			],
			["iPhone", () => push(), { ios: { keyReadable: ["kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly"] } }],
		]);
	},
);

phoneProjects.it(
	"Android shows a message under its collapse id or else its own id, so a second delivery replaces the first",
	[partWithPlugin("push")],
	function* ({ push, syncs }) {
		yield* syncs("android");

		yield* outcomes([["Android", () => push(), { android: { replaces: ['"k", id'] } }]]);
	},
);

phoneProjects.it("a development build answers its own host", [partWithPlugin("push")], function* ({ push, syncsFor }) {
	yield* syncsFor("http://localhost:3000");

	const answersAt = ["http://localhost:3000/push/answer"];
	yield* outcomes([["projects", () => push(), { android: { answersAt }, ios: { answersAt } }]]);
});

phoneProjects.it(
	"quotes and backslashes in a button reach both phones as they were written",
	[
		partWithPlugin("push"),
		declared("names a button with quotes", {
			parts: { push: { actions: { usual: [{ id: "log", title: String.raw`Say "\(done)"` }] }, channel: "Reminders" } },
		}),
	],
	function* ({ push, syncs }) {
		yield* syncs();

		const text = String.raw`"Say \"\\(done)\""`;
		yield* outcomes([
			["projects", () => push(), { android: { buttons: [`"log", ${text}, false`] }, ios: { buttons: [`"log", title: ${text}, options: []`] } }],
		]);
	},
);

phoneProjects.it("an app without the push part needs no settings of Firebase", [], function* ({ push, syncs }) {
	yield* syncs();

	yield* outcomes([["projects", () => push(), { android: { settings: undefined }, ios: { environments: [] } }]]);
});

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
	"an iPhone's project alone needs no settings of Firebase",
	[partWithPlugin("push"), googleServices("are not named", { unset: true })],
	function* ({ syncs }) {
		expect(yield* syncs("ios")).toStrictEqual(["ios/: written"]);
	},
);

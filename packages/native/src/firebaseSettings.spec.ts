import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { googleServicesFor } from "#test/googleServicesFor.ts";
import { notes } from "#test/notes.ts";
import { partWithPlugin, phoneProjects } from "#test/phoneProjects.ts";

phoneProjects.it(
	"an author who wants notifications gets the iPhone's project at once, and hears for Android what is wrong with Firebase's settings each time",
	[partWithPlugin("push")],
	function* ({ filesBelow, firebaseSettings, syncs }) {
		yield* firebaseSettings("are not named", { unset: true });
		yield* outcomes([
			["iPhone alone", () => syncs("ios"), ["ios/: written"]],
			["not named", () => syncs(), expect.stringMatching(/google-services\.json from Firebase console[\s\S]*set the variable GOOGLE_SERVICES_FILE/u)],
		]);

		yield* firebaseSettings("lie beside the app in its repository", { inside: "../google-services.json" });
		expect(yield* syncs()).toMatch(/Move google-services\.json out of the repository/u);

		yield* firebaseSettings("are the key of a service account", { text: '{"type":"service_account"}' });
		expect(yield* syncs()).toMatch(/is no google-services\.json/u);

		yield* firebaseSettings("know only the app of the store", { text: googleServicesFor(notes.app.id, "com.example.other") });
		yield* outcomes([
			["without the debug build", () => syncs(), expect.stringMatching(/does not know com\.example\.notes\.debug\. Add an Android app/u)],
			["Android project", () => filesBelow("android"), []],
		]);
	},
);

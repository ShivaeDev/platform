import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notes } from "#test/notes.ts";
import { phoneProjects, synced } from "#test/phoneProjects.ts";

phoneProjects.it(
	"the purpose strings and entitlements that the app's own plugins need reach the iOS project, which Xcode signs with them, and change no other file",
	[synced()],
	function* ({ declares, differences, ios, syncs }) {
		yield* declares("names what the app's own plugins need on iOS", { ...notes.app, ios: notes.ios });
		yield* syncs();

		yield* outcomes([
			[
				"iOS",
				() => ios(),
				{
					entitled: true,
					entitlements: [
						["com.apple.developer.healthkit", true],
						["com.apple.developer.healthkit.access", []],
						["com.apple.developer.healthkit.background-delivery", true],
					],
					purposes: [
						["NSCameraUsageDescription", "Notes scans a barcode into a note."],
						["NSHealthShareUsageDescription", "Notes shows your steps beside your notes of the day."],
						["NSHealthUpdateUsageDescription", "Notes saves the walks you note down."],
						["NSMicrophoneUsageDescription", "Notes records a voice note."],
					],
				},
			],
			[
				"changed files",
				() => Effect.map(differences(), (files) => files.toSorted((left, right) => left.localeCompare(right))),
				[
					"ios/.shivaedev-native.json",
					"ios/App/App.xcodeproj/project.pbxproj",
					"ios/App/App/App.entitlements",
					"ios/App/App/Info.plist",
					"src/nativeApp.ts",
				],
			],
		]);
	},
);

import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { ReleaseOptions } from "#test/release/run.ts";
import { hostAnswersFeed, takesUpdates } from "#test/release/servedUpdates.ts";
import {
	breaks,
	declares,
	holds,
	keychainPassword,
	keychainWithout,
	keyInside,
	nothingIgnored,
	notInvited,
	onLinux,
	releases,
	setTo,
	toolVersion,
	waitsInPlay,
	withoutTool,
	withPush,
} from "#test/release/story.ts";

const HEADING = "refused: Nothing was built or uploaded. Before this release can start:";

type Refusal = readonly [what: string, givens: Parameters<typeof releases.it>[1], problems: readonly unknown[], options?: ReleaseOptions];

// Each release has one problem for every check that does not wait for another one.
const REFUSALS: readonly Refusal[] = [
	[
		"a Mac and a host on which nothing is set up yet",
		[
			withPush,
			takesUpdates("it takes"),
			hostAnswersFeed("does not serve updates", 404),
			setTo("ANDROID_SIGNING_STORE_FILE", ""),
			setTo("ANDROID_SIGNING_KEY_ALIAS", ""),
			setTo("PLAY_SERVICE_ACCOUNT_FILE", ""),
			setTo("GOOGLE_SERVICES_FILE", ""),
			withoutTool("java"),
			setTo("ANDROID_HOME", ""),
		],
		[
			expect.stringContaining("Set the variable ANDROID_SIGNING_STORE_FILE to the path of the keystore"),
			expect.stringContaining("Set the variable ANDROID_SIGNING_KEY_ALIAS to the alias"),
			expect.stringContaining("Set the variable PLAY_SERVICE_ACCOUNT_FILE to the path of the JSON key"),
			expect.stringContaining("set the variable GOOGLE_SERVICES_FILE"),
			expect.stringContaining("Install a JDK from 21 to 27 and set JAVA_HOME to it; no Java runs here"),
			expect.stringMatching(/Install the Android SDK.*set ANDROID_HOME/u),
			expect.stringContaining("Deploy the site with nativeRoutes among its routes; https://notes.acme.app answered 404"),
		],
	],
	[
		"keys in the repository, a password that is not in the Keychain, changes in no commit, an Android SDK that lacks the platform and a host without an update",
		[
			takesUpdates("it takes"),
			hostAnswersFeed("has no update", { release: null }),
			holds("src/main.ts was edited", "src/main.ts", "// more\n"),
			holds("src/more.ts is new", "src/more.ts", "// more\n"),
			holds("Android Studio wrote another SDK into the project", "android/local.properties", "sdk.dir=/elsewhere/sdk\n"),
			keyInside("ANDROID_SIGNING_STORE_FILE"),
			keyInside("PLAY_SERVICE_ACCOUNT_FILE"),
			keychainWithout("password"),
		],
		[
			expect.stringMatching(/Commit or undo every change.*: src\/main\.ts, src\/more\.ts$/u),
			expect.stringContaining("Move the keystore out of the repository"),
			expect.stringMatching(
				/Unlock this Mac's login Keychain and allow the access.*could not be found in the keychain\. If it is not, put it there: security add-generic-password -s app\.acme\.notes-android-upload -a upload -w$/u,
			),
			expect.stringContaining("Move the service account key out of the repository"),
			expect.stringContaining('Run sdkmanager "platforms;android-37.0"; the Android SDK at /elsewhere/sdk does not have it'),
			expect.stringMatching(
				/Set NATIVE_UPDATE_KEY for the build for production, run shivaedev-native updates build after the web build there, and deploy the site/u,
			),
		],
	],
	[
		"a keystore that does not exist, a password that 1Password does not give on Linux, a sign-in that Google refuses, an old Java and an update that another key signed",
		[
			takesUpdates("another key signed", { key: "another" }),
			setTo("ANDROID_SIGNING_STORE_FILE", "/nowhere/upload.jks"),
			onLinux("refuses"),
			breaks("POST token", 400),
			toolVersion("java", "17.0.9"),
		],
		[
			expect.stringContaining("There is no keystore at /nowhere/upload.jks"),
			expect.stringMatching(
				/Let 1Password's service account read op:\/\/Releases\/Notes upload key\/password, and set OP_SERVICE_ACCOUNT_TOKEN to its token\..*isn't an item/u,
			),
			expect.stringMatching(
				/Check this computer's date and time, and in the Google Cloud console that the JSON key still exists.*releases@notes\.iam/u,
			),
			expect.stringContaining("Install a JDK from 21 to 27 and set JAVA_HOME to it; this one is 17"),
			expect.stringContaining("Deploy the site from this declaration, signed with the key that belongs to its publicKey"),
		],
	],
	[
		"a password that does not open the keystore, a service account that nobody invited and a build that people would be told is too old",
		[takesUpdates("needs a newer build", { declared: 9, needs: 10 }), keychainPassword("giraffe-0815"), notInvited],
		[
			expect.stringMatching(/The key upload in .*upload\.jks cannot be used.*password was incorrect/u),
			expect.stringMatching(
				/project of releases@notes\.iam\S+, and invite that address in Play Console > Users and permissions with "View app information" and "Release apps to testing tracks"/u,
			),
			expect.stringContaining("Release build 9 or a later one, or lower parts.updates.minimumBuild.android in src/nativeApp.ts"),
			expect.stringContaining("Deploy the site from this declaration; the update that https://notes.acme.app serves needs build 10"),
		],
	],
	[
		"an example's origin, a Linux computer that does not know where 1Password has the password, a used build number and releases that wait in Google Play",
		[
			declares("has the origin of an example", { origin: "https://notes.example.com" }),
			withoutTool("security"),
			waitsInPlay("is not sent for review", "production", "NOT_SENT_FOR_REVIEW"),
			waitsInPlay("is in review", "beta", "IN_REVIEW"),
			waitsInPlay("is approved and not published", "alpha", "APPROVED_NOT_PUBLISHED"),
			waitsInPlay("is in review", "qa", "IN_REVIEW"),
		],
		[
			expect.stringContaining("Declare the origin people use in src/nativeApp.ts; no phone reaches https://notes.example.com"),
			expect.stringContaining("Set the variable ANDROID_SIGNING_PASSWORD_REFERENCE to where 1Password has the keystore's password"),
			expect.stringContaining("Choose --build 8 or higher; Google Play already has build 7"),
			expect.stringContaining("Wait until the review of 2.0.0 on the track qa ends"),
			expect.stringContaining(
				"Send 2.0.0 on the track production for review or discard it in Play Console > Publishing overview; it is not sent yet, and this release could take it along",
			),
			expect.stringContaining("Wait until the review of 2.0.0 on the track beta ends; Google Play refuses this release while a review runs"),
			expect.stringMatching(
				/Wait until 2\.0\.0 on the track alpha is published on its planned day, or discard it\..*Do not publish it only to get a test build out/u,
			),
		],
		{ build: 7 },
	],
];

for (const [what, givens, problems, options] of REFUSALS) {
	releases.it(
		`a release for Android refuses ${what}, says at once what to do about each, and builds nothing`,
		givens,
		function* ({ builds, releases: release }) {
			const printed = yield* release("android", options);

			expect(printed.split("\n")).toStrictEqual([HEADING, ...problems]);
			expect(yield* builds()).toStrictEqual([]);
		},
	);
}

releases.it(
	"the first release stops when sync has to change .gitignore, so that the commit it names is what it builds",
	[nothingIgnored],
	function* ({ builds, releases: release }) {
		yield* outcomes([
			[
				"release",
				() => release("android"),
				expect.stringMatching(/^refused: Nothing was built or uploaded[\s\S]*Commit or undo every change[^\n]*: \.gitignore/u),
			],
			["builds", () => builds(), []],
		]);
	},
);

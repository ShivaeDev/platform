import { folderNames } from "#rules/files/folderNames.ts";
import { otherNames } from "#rules/files/otherNames.ts";
import { capacitorFiles } from "#test/capacitorFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const ADDED = [
	"android/app/src/main/assets/font/OFL.txt",
	"android/app/src/main/res/drawable/button_background.9.png",
	"android/app/src/main/res/values-b+sr+Latn/strings.xml",
	"android/app/src/main/res/values-Night/colors.xml",
	"android/app/src/main/res/values-pt-rBR/strings.xml",
	"android/app/src/main/res/values/AppColors.xml",
	"design/Sources/logo.svg",
	"icons/src/main/res/mipmap-hdpi/ic_launcher.png",
	"ios/App/App/OldScreens/Login.swift",
	"ios/App/App/Splash_Dark.png",
	"ios/App/CapApp-SPM/Sources/CapApp-SPM/Helpers/Bridge.swift",
];

const phoneApp = repositoryHas(...capacitorFiles, ...ADDED.map((path) => ({ content: "", path })));

const MISNAMED = [
	[
		folderNames,
		["android/app/src/main/res/values-Night", "design/Sources", "ios/App/App/OldScreens", "ios/App/CapApp-SPM/Sources/CapApp-SPM/Helpers"],
	],
	[otherNames, ["android/app/src/main/res/values/AppColors.xml", "icons/src/main/res/mipmap-hdpi/ic_launcher.png", "ios/App/App/Splash_Dark.png"]],
] as const;

for (const [rule, expected] of MISNAMED) {
	ruleStory.it(
		`${rule.id} leaves the names Xcode and Android require alone and reports the ones the author chose`,
		[phoneApp],
		function* ({ check, locations }) {
			yield* check(rule);

			yield* assertThat(yield* locations(), (actual) => actual.toEqual(expected));
		},
	);
}

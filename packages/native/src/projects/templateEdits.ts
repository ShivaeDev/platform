import { Result } from "effect";
import { SyncFailed } from "#SyncFailed.ts";

export interface TemplateEdit {
	readonly anchor: string;
	readonly count: number;
	readonly replacement: string;
}

const PRIVACY_FILE = "A1C0DE000000000000000001 /* PrivacyInfo.xcprivacy */";
const PRIVACY_BUILD = "A1C0DE000000000000000002 /* PrivacyInfo.xcprivacy in Resources */";
const INFO_IN_GROUP = "\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n";
const CONFIG_IN_RESOURCES = "\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n";

// Capacitor's Xcode project knows neither a privacy manifest nor entitlements, so both are added beside what it lists. iOS 16.4 is
// the first whose WebView parses what Vite writes for its default target and the regular expressions in effect.
export function xcodeProjectEdits(id: string, entitled: boolean): readonly TemplateEdit[] {
	return [
		{
			anchor: "/* End PBXBuildFile section */",
			count: 1,
			replacement: `\t\t${PRIVACY_BUILD} = {isa = PBXBuildFile; fileRef = ${PRIVACY_FILE}; };\n/* End PBXBuildFile section */`,
		},
		{
			anchor: "/* End PBXFileReference section */",
			count: 1,
			replacement: `\t\t${PRIVACY_FILE} = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n/* End PBXFileReference section */`,
		},
		{ anchor: INFO_IN_GROUP, count: 1, replacement: `${INFO_IN_GROUP}\t\t\t\t${PRIVACY_FILE},\n` },
		{ anchor: CONFIG_IN_RESOURCES, count: 1, replacement: `${CONFIG_IN_RESOURCES}\t\t\t\t${PRIVACY_BUILD},\n` },
		{
			anchor: "PRODUCT_BUNDLE_IDENTIFIER = com.getcapacitor.App;",
			count: 2,
			replacement: `${entitled ? "CODE_SIGN_ENTITLEMENTS = App/App.entitlements;\n\t\t\t\t" : ""}PRODUCT_BUNDLE_IDENTIFIER = ${id};`,
		},
		{ anchor: "IPHONEOS_DEPLOYMENT_TARGET = 15.0;", count: 4, replacement: "IPHONEOS_DEPLOYMENT_TARGET = 16.4;" },
	];
}

// Android 8 is the first version that draws the launcher icon from layers.
export const ANDROID_VARIABLES_EDITS: readonly TemplateEdit[] = [{ anchor: "minSdkVersion = 24\n", count: 1, replacement: "minSdkVersion = 26\n" }];

export function editTemplate(file: string, text: string, edits: readonly TemplateEdit[], capacitor: string): Result.Result<string, SyncFailed> {
	let edited = text;
	for (const { anchor, count, replacement } of edits) {
		const pieces = edited.split(anchor);
		if (pieces.length - 1 !== count) {
			return Result.fail(
				new SyncFailed({
					message: `The project template of Capacitor ${capacitor} has changed: ${file} holds ${JSON.stringify(anchor.trim())} ${pieces.length - 1} times instead of ${count}, so this version of @shivaedev/native cannot generate projects from it`,
				}),
			);
		}
		edited = pieces.join(replacement);
	}
	return Result.succeed(edited);
}

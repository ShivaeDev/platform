import type { TemplateEdit } from "#projects/templateEdits.ts";
import { after, before, buildFile, fileReference } from "#projects/xcode/edit.ts";

const PRIVACY_FILE = "A1C0DE000000000000000001 /* PrivacyInfo.xcprivacy */";
const PRIVACY_BUILD = "A1C0DE000000000000000002 /* PrivacyInfo.xcprivacy in Resources */";
const INFO_IN_GROUP = "\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n";
const CONFIG_IN_RESOURCES = "\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n";

// Capacitor's Xcode project knows neither a privacy manifest nor entitlements, so both are added beside what it lists. iOS 16.4 is
// the first whose WebView parses what Vite writes for its default target and the regular expressions in effect.
export function appEdits(id: string, entitled: boolean): readonly TemplateEdit[] {
	return [
		before("/* End PBXBuildFile section */", buildFile(PRIVACY_BUILD, PRIVACY_FILE)),
		before("/* End PBXFileReference section */", fileReference(PRIVACY_FILE, "text.xml", "PrivacyInfo.xcprivacy")),
		after(INFO_IN_GROUP, `\t\t\t\t${PRIVACY_FILE},\n`),
		after(CONFIG_IN_RESOURCES, `\t\t\t\t${PRIVACY_BUILD},\n`),
		{
			anchor: "PRODUCT_BUNDLE_IDENTIFIER = com.getcapacitor.App;",
			count: 2,
			replacement: `${entitled ? "CODE_SIGN_ENTITLEMENTS = App/App.entitlements;\n\t\t\t\t" : ""}PRODUCT_BUNDLE_IDENTIFIER = ${id};`,
		},
		{ anchor: "IPHONEOS_DEPLOYMENT_TARGET = 16.0;", count: 4, replacement: "IPHONEOS_DEPLOYMENT_TARGET = 16.4;" },
	];
}

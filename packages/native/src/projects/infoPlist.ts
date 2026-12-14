import type { NativeApp } from "#NativeApp.ts";
import { isLight } from "#projects/color.ts";
import type { ProjectPart } from "#projects/parts.ts";
import { plist } from "#projects/plist.ts";

const SCENES = {
	"UIApplicationSupportsMultipleScenes": false,
	"UISceneConfigurations": {
		"UIWindowSceneSessionRoleApplication": [
			{
				"UISceneConfigurationName": "Default Configuration",
				"UISceneDelegateClassName": "$(PRODUCT_MODULE_NAME).SceneDelegate",
				"UISceneStoryboardFile": "Main",
			},
		],
	},
};

// The keys of Capacitor's template. Build settings fill in the $(...) values, so a release passes its version to Xcode.
export function infoPlist({ background, name }: NativeApp, parts: readonly ProjectPart[]): string {
	return plist({
		"CAPACITOR_DEBUG": "$(CAPACITOR_DEBUG)",
		"CFBundleDevelopmentRegion": "en",
		"CFBundleDisplayName": name,
		"CFBundleExecutable": "$(EXECUTABLE_NAME)",
		"CFBundleIdentifier": "$(PRODUCT_BUNDLE_IDENTIFIER)",
		"CFBundleInfoDictionaryVersion": "6.0",
		"CFBundleName": "$(PRODUCT_NAME)",
		"CFBundlePackageType": "APPL",
		"CFBundleShortVersionString": "$(MARKETING_VERSION)",
		"CFBundleVersion": "$(CURRENT_PROJECT_VERSION)",
		"ITSAppUsesNonExemptEncryption": false,
		"LSRequiresIPhoneOS": true,
		"UIApplicationSceneManifest": SCENES,
		"UILaunchStoryboardName": "LaunchScreen",
		"UIMainStoryboardFile": "Main",
		"UIRequiredDeviceCapabilities": ["armv7"],
		"UIStatusBarStyle": isLight(background) ? "UIStatusBarStyleDarkContent" : "UIStatusBarStyleLightContent",
		"UISupportedInterfaceOrientations": [
			"UIInterfaceOrientationPortrait",
			"UIInterfaceOrientationLandscapeLeft",
			"UIInterfaceOrientationLandscapeRight",
		],
		"UISupportedInterfaceOrientations~ipad": [
			"UIInterfaceOrientationPortrait",
			"UIInterfaceOrientationPortraitUpsideDown",
			"UIInterfaceOrientationLandscapeLeft",
			"UIInterfaceOrientationLandscapeRight",
		],
		"UIViewControllerBasedStatusBarAppearance": true,
		...Object.assign({}, ...parts.map(({ ios }) => ios?.info)),
	});
}

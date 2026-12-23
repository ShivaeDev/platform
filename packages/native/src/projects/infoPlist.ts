import type { NativeApp } from "#NativeApp.ts";
import { isLight } from "#projects/color.ts";
import type { ProjectPart } from "#projects/Part.ts";
import { plist } from "#projects/plist.ts";

// The keys of Capacitor's template. Build settings fill in the $(...) values, so a release passes its version to Xcode.
export function infoPlist({ background, name }: NativeApp, parts: readonly ProjectPart[]): string {
	return plist({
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
		"UIApplicationSceneManifest": { "UIApplicationSupportsMultipleScenes": false },
		"UILaunchStoryboardName": "LaunchScreen",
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

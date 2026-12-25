import type { Platform } from "#projects/platform.ts";

// Everything that `cap sync` writes into a project.
export const linkedPaths: Readonly<Record<Platform, readonly string[]>> = {
	android: [
		"android/capacitor-cordova-android-plugins",
		"android/app/capacitor.build.gradle",
		"android/app/src/main/assets",
		"android/app/src/main/assets/capacitor.config.json",
		"android/app/src/main/assets/capacitor.plugins.json",
		"android/app/src/main/res/xml/config.xml",
		"android/capacitor.settings.gradle",
	],
	ios: [
		"ios/capacitor-cordova-ios-plugins",
		"ios/App/App/capacitor.config.json",
		"ios/App/App/config.xml",
		"ios/App/App/public",
		"ios/App/CapApp-SPM/Package.swift",
		"ios/App/CapApp-SPM/symlinks",
	],
};

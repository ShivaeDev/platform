import { EXTENSION } from "#projects/push/extensionId.ts";
import { XCODE_OBJECTS } from "#projects/push/xcode/objects.ts";
import { LINKS_TEXT, TARGET_TEXT, xcodeTarget } from "#projects/push/xcode/target.ts";
import type { TemplateEdit } from "#projects/templateEdits.ts";

const {
	APP_TARGET,
	CENTER,
	CENTER_IN_APP,
	CONFIGURATIONS,
	DEBUG,
	DEPENDENCY,
	EMBED,
	EMBEDDED,
	ENTITLEMENTS,
	GROUP,
	INFO,
	KEY,
	KEY_IN_APP,
	KEY_IN_EXTENSION,
	PRODUCT,
	RELEASE,
	SEAL,
	SEAL_IN_EXTENSION,
	SERVICE,
	SERVICE_IN_EXTENSION,
	SOURCES,
	TARGET,
} = XCODE_OBJECTS;

function before(anchor: string, text: string): TemplateEdit {
	return { anchor, count: 1, replacement: `${text}${anchor}` };
}

function after(anchor: string, text: string): TemplateEdit {
	return { anchor, count: 1, replacement: `${anchor}${text}` };
}

function buildFile(name: string, file: string, settings = ""): string {
	return `\t\t${name} = {isa = PBXBuildFile; fileRef = ${file};${settings} };\n`;
}

function fileReference(name: string, type: string, path: string): string {
	return `\t\t${name} = {isa = PBXFileReference; lastKnownFileType = ${type}; path = ${path}; sourceTree = "<group>"; };\n`;
}

// Capacitor's Xcode project with a second target that holds the extension, and the app's own three files for notifications. Apple's push
// environment follows the build, as the profile that signs it does.
export function xcodeEdits(id: string): readonly TemplateEdit[] {
	return [
		before(
			"/* End PBXBuildFile section */",
			[
				buildFile(KEY_IN_APP, KEY),
				buildFile(CENTER_IN_APP, CENTER),
				buildFile(KEY_IN_EXTENSION, KEY),
				buildFile(SEAL_IN_EXTENSION, SEAL),
				buildFile(SERVICE_IN_EXTENSION, SERVICE),
				buildFile(EMBEDDED, PRODUCT, " settings = {ATTRIBUTES = (RemoveHeadersOnCopy, ); };"),
			].join(""),
		),
		before("/* Begin PBXFileReference section */", LINKS_TEXT),
		before(
			"/* End PBXFileReference section */",
			[
				fileReference(KEY, "sourcecode.swift", "PushKey.swift"),
				fileReference(SEAL, "sourcecode.swift", "PushSeal.swift"),
				fileReference(SERVICE, "sourcecode.swift", "NotificationService.swift"),
				fileReference(CENTER, "sourcecode.swift", "PushNotifications.swift"),
				fileReference(INFO, "text.plist.xml", "Info.plist"),
				fileReference(ENTITLEMENTS, "text.plist.entitlements", "Push.entitlements"),
				`\t\t${PRODUCT} = {isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = ${EXTENSION}.appex; sourceTree = BUILT_PRODUCTS_DIR; };\n`,
			].join(""),
		),
		after("\t\t\t\t504EC3061FED79650016851F /* App */,\n", `\t\t\t\t${GROUP},\n`),
		after("\t\t\t\t504EC3041FED79650016851F /* App.app */,\n", `\t\t\t\t${PRODUCT},\n`),
		after("\t\t\t\t9575E848302683D5004C1ED7 /* SceneDelegate.swift */,\n", `\t\t\t\t${CENTER},\n`),
		before(
			"/* End PBXGroup section */",
			`		${GROUP} = {
			isa = PBXGroup;
			children = (
				${SERVICE},
				${KEY},
				${SEAL},
				${INFO},
				${ENTITLEMENTS},
			);
			path = ${EXTENSION};
			sourceTree = "<group>";
		};
`,
		),
		{
			anchor: "\t\t\t\t504EC3021FED79650016851F /* Resources */,\n\t\t\t);\n\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n",
			count: 1,
			replacement: `\t\t\t\t504EC3021FED79650016851F /* Resources */,\n\t\t\t\t${EMBED},\n\t\t\t);\n\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t\t${DEPENDENCY},\n`,
		},
		before("/* End PBXNativeTarget section */", TARGET_TEXT),
		after(`\t\t\ttargets = (\n\t\t\t\t${APP_TARGET},\n`, `\t\t\t\t${TARGET},\n`),
		after("\t\t\t\t9575E849302683D7004C1ED7 /* SceneDelegate.swift in Sources */,\n", `\t\t\t\t${CENTER_IN_APP},\n\t\t\t\t${KEY_IN_APP},\n`),
		before(
			"/* End PBXSourcesBuildPhase section */",
			`		${SOURCES} = {
			isa = PBXSourcesBuildPhase;
			buildActionMask = 2147483647;
			files = (
				${SERVICE_IN_EXTENSION},
				${KEY_IN_EXTENSION},
				${SEAL_IN_EXTENSION},
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
`,
		),
		before('\t\t\t\tSWIFT_OPTIMIZATION_LEVEL = "-Onone";\n', "\t\t\t\tAPS_ENVIRONMENT = development;\n"),
		before("\t\t\t\tSWIFT_COMPILATION_MODE = wholemodule;\n", "\t\t\t\tAPS_ENVIRONMENT = production;\n"),
		before("/* End XCBuildConfiguration section */", xcodeTarget(id)),
		before(
			"/* End XCConfigurationList section */",
			`		${CONFIGURATIONS} = {
			isa = XCConfigurationList;
			buildConfigurations = (
				${DEBUG},
				${RELEASE},
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		};
`,
		),
	];
}

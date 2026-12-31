import type { Push } from "#Push.ts";
import { soundFile } from "#projects/push/soundFile.ts";
import type { TemplateEdit } from "#projects/templateEdits.ts";
import { after, before, buildFile, fileReference } from "#projects/xcode/edit.ts";
import { objectId } from "#projects/xcode/objectId.ts";

const OWNER = 1;
const KEY = `${objectId(OWNER, 1)} /* PushKey.swift */`;
const CENTER = `${objectId(OWNER, 2)} /* PushNotifications.swift */`;
const KEY_IN_APP = `${objectId(OWNER, 3)} /* PushKey.swift in Sources */`;
const CENTER_IN_APP = `${objectId(OWNER, 4)} /* PushNotifications.swift in Sources */`;

const FIRST_SOUND = 5;

function soundEdits(names: readonly string[]): readonly TemplateEdit[] {
	const files = names.map((name, index) => ({
		file: `${objectId(OWNER, FIRST_SOUND + index * 2)} /* ${soundFile(name)} */`,
		inApp: `${objectId(OWNER, FIRST_SOUND + index * 2 + 1)} /* ${soundFile(name)} in Resources */`,
		name,
	}));
	return [
		before("/* End PBXBuildFile section */", files.map(({ file, inApp }) => buildFile(inApp, file)).join("")),
		before("/* End PBXFileReference section */", files.map(({ file, name }) => fileReference(file, "audio.wav", soundFile(name))).join("")),
		after("\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n", files.map(({ file }) => `\t\t\t\t${file},\n`).join("")),
		after("\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n", files.map(({ inApp }) => `\t\t\t\t${inApp},\n`).join("")),
	];
}

// The app's own two files for notifications. Apple's push environment follows the build, as the profile that signs it does.
const codeEdits: readonly TemplateEdit[] = [
	before("/* End PBXBuildFile section */", `${buildFile(KEY_IN_APP, KEY)}${buildFile(CENTER_IN_APP, CENTER)}`),
	before(
		"/* End PBXFileReference section */",
		`${fileReference(KEY, "sourcecode.swift", "PushKey.swift")}${fileReference(CENTER, "sourcecode.swift", "PushNotifications.swift")}`,
	),
	after("\t\t\t\t9575E848302683D5004C1ED7 /* SceneDelegate.swift */,\n", `\t\t\t\t${CENTER},\n\t\t\t\t${KEY},\n`),
	after("\t\t\t\t9575E849302683D7004C1ED7 /* SceneDelegate.swift in Sources */,\n", `\t\t\t\t${CENTER_IN_APP},\n\t\t\t\t${KEY_IN_APP},\n`),
	before('\t\t\t\tSWIFT_OPTIMIZATION_LEVEL = "-Onone";\n', "\t\t\t\tAPS_ENVIRONMENT = development;\n"),
	before("\t\t\t\tSWIFT_COMPILATION_MODE = wholemodule;\n", "\t\t\t\tAPS_ENVIRONMENT = production;\n"),
];

export function xcodeEdits({ sounds = {} }: Push): readonly TemplateEdit[] {
	return [...codeEdits, ...soundEdits(Object.keys(sounds))];
}

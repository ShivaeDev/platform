import type { AppExtension } from "#projects/Part.ts";
import type { TemplateEdit } from "#projects/templateEdits.ts";
import { after, before, buildFile, fileReference } from "#projects/xcode/edit.ts";
import { type ExtensionObjects, extensionObjects } from "#projects/xcode/extensionObjects.ts";
import {
	configurationListText,
	configurationsText,
	dependencyText,
	folderText,
	groupText,
	phaseText,
	proxyText,
	targetText,
} from "#projects/xcode/extensionTarget.ts";
import { objectId } from "#projects/xcode/objectId.ts";

// Capacitor's project gets the privacy manifest as the first two of these.
const EMBED = `${objectId(0, 3)} /* Embed Foundation Extensions */`;
const APP_TARGET = "504EC3031FED79650016851F /* App */";
const APP_PHASES = "\t\t\t\t504EC3021FED79650016851F /* Resources */,\n\t\t\t);\n\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n";

function section(name: string, text: string): string {
	return `/* Begin ${name} section */\n${text}/* End ${name} section */\n\n`;
}

function embedText(embedded: string): string {
	return `		${EMBED} = {
			isa = PBXCopyFilesBuildPhase;
			buildActionMask = 2147483647;
			dstPath = "";
			dstSubfolderSpec = 13;
			files = (
${embedded}			);
			name = "Embed Foundation Extensions";
			runOnlyForDeploymentPostprocessing = 0;
		};
`;
}

function files({ embedded, entitlements, extension: { name }, info, product }: ExtensionObjects) {
	return {
		embedded: buildFile(embedded, product, " settings = {ATTRIBUTES = (RemoveHeadersOnCopy, ); };"),
		references: [
			fileReference(info, "text.plist.xml", "Info.plist"),
			fileReference(entitlements, "text.plist.entitlements", `${name}.entitlements`),
			`\t\t${product} = {isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = ${name}.appex; sourceTree = BUILT_PRODUCTS_DIR; };\n`,
		].join(""),
	};
}

// Capacitor's Xcode project with a target for each extension, which the app embeds.
export function extensionEdits(extensions: readonly AppExtension[]): readonly TemplateEdit[] {
	if (extensions.length === 0) {
		return [];
	}
	const all = extensions.map(extensionObjects);
	function each(text: (objects: ExtensionObjects) => string): string {
		return all.map(text).join("");
	}
	function listed(name: "dependency" | "embedded" | "product" | "target"): string {
		return each((objects) => `\t\t\t\t${objects[name]},\n`);
	}
	const linked = [
		section("PBXContainerItemProxy", each(proxyText)),
		section("PBXCopyFilesBuildPhase", embedText(listed("embedded"))),
		section("PBXFileSystemSynchronizedRootGroup", each(folderText)),
		section("PBXTargetDependency", each(dependencyText)),
	].join("");
	return [
		before(
			"/* End PBXBuildFile section */",
			each((objects) => files(objects).embedded),
		),
		before("/* Begin PBXFileReference section */", linked),
		before(
			"/* End PBXFileReference section */",
			each((objects) => files(objects).references),
		),
		after(
			"\t\t\t\t504EC3061FED79650016851F /* App */,\n",
			each(({ folder, group }) => `\t\t\t\t${group},\n\t\t\t\t${folder},\n`),
		),
		after("\t\t\t\t504EC3041FED79650016851F /* App.app */,\n", listed("product")),
		before("/* End PBXGroup section */", each(groupText)),
		{
			anchor: APP_PHASES,
			count: 1,
			replacement: `${APP_PHASES.replace(" /* Resources */,\n", ` /* Resources */,\n\t\t\t\t${EMBED},\n`)}${listed("dependency")}`,
		},
		before("/* End PBXNativeTarget section */", each(targetText)),
		after(`\t\t\ttargets = (\n\t\t\t\t${APP_TARGET},\n`, listed("target")),
		before(
			"/* End PBXResourcesBuildPhase section */",
			each(({ resources }) => phaseText(resources, "PBXResourcesBuildPhase")),
		),
		before(
			"/* End PBXSourcesBuildPhase section */",
			each(({ sources }) => phaseText(sources, "PBXSourcesBuildPhase")),
		),
		before("/* End XCBuildConfiguration section */", each(configurationsText)),
		before("/* End XCConfigurationList section */", each(configurationListText)),
	];
}

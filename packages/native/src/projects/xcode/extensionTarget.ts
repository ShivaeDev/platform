import type { ExtensionObjects } from "#projects/xcode/extensionObjects.ts";

const PROJECT = "504EC2FC1FED79650016851F /* Project object */";

export function targetText({ configurations, extension: { name }, folder, product, resources, sources, target }: ExtensionObjects): string {
	return `		${target} = {
			isa = PBXNativeTarget;
			buildConfigurationList = ${configurations};
			buildPhases = (
				${sources},
				${resources},
			);
			buildRules = (
			);
			dependencies = (
			);
			fileSystemSynchronizedGroups = (
				${folder},
			);
			name = ${name};
			productName = ${name};
			productReference = ${product};
			productType = "com.apple.product-type.app-extension";
		};
`;
}

export function phaseText(phase: string, isa: string): string {
	return `		${phase} = {
			isa = ${isa};
			buildActionMask = 2147483647;
			files = (
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
`;
}

export function proxyText({ extension: { name }, proxy, target }: ExtensionObjects): string {
	return `		${proxy} = {
			isa = PBXContainerItemProxy;
			containerPortal = ${PROJECT};
			proxyType = 1;
			remoteGlobalIDString = ${target.slice(0, 24)};
			remoteInfo = ${name};
		};
`;
}

export function dependencyText({ dependency, proxy, target }: ExtensionObjects): string {
	return `		${dependency} = {
			isa = PBXTargetDependency;
			target = ${target};
			targetProxy = ${proxy};
		};
`;
}

// The folder stands in the project as it is on the disk, so Xcode compiles each file in it and an edit in Xcode reaches the application's own.
export function folderText({ extension, folder }: ExtensionObjects): string {
	return `		${folder} = {
			isa = PBXFileSystemSynchronizedRootGroup;
			path = "${extension.code}";
			sourceTree = "<group>";
		};
`;
}

export function groupText({ entitlements, extension: { name }, group, info }: ExtensionObjects): string {
	return `		${group} = {
			isa = PBXGroup;
			children = (
				${info},
				${entitlements},
			);
			path = ${name};
			sourceTree = "<group>";
		};
`;
}

function configurationText(object: string, title: string, { id, name }: ExtensionObjects["extension"]): string {
	return `		${object} = {
			isa = XCBuildConfiguration;
			buildSettings = {
				APPLICATION_EXTENSION_API_ONLY = YES;
				CODE_SIGN_ENTITLEMENTS = ${name}/${name}.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				INFOPLIST_FILE = ${name}/Info.plist;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
					"@executable_path/../../Frameworks",
				);
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = ${id};
				PRODUCT_NAME = "$(TARGET_NAME)";
				SKIP_INSTALL = YES;
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = "1,2";
			};
			name = ${title};
		};
`;
}

export function configurationsText({ debug, extension, release }: ExtensionObjects): string {
	return `${configurationText(debug, "Debug", extension)}${configurationText(release, "Release", extension)}`;
}

export function configurationListText({ configurations, debug, release }: ExtensionObjects): string {
	return `		${configurations} = {
			isa = XCConfigurationList;
			buildConfigurations = (
				${debug},
				${release},
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		};
`;
}

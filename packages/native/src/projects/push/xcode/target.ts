import { EXTENSION, extensionId } from "#projects/push/extensionId.ts";
import { XCODE_OBJECTS } from "#projects/push/xcode/objects.ts";

const { CONFIGURATIONS, DEBUG, DEPENDENCY, EMBED, EMBEDDED, PRODUCT, PROJECT, PROXY, RELEASE, SOURCES, TARGET } = XCODE_OBJECTS;

function configuration(name: string, title: string, id: string): string {
	return `		${name} = {
			isa = XCBuildConfiguration;
			buildSettings = {
				APPLICATION_EXTENSION_API_ONLY = YES;
				CODE_SIGN_ENTITLEMENTS = ${EXTENSION}/${EXTENSION}.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				INFOPLIST_FILE = ${EXTENSION}/Info.plist;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
					"@executable_path/../../Frameworks",
				);
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = ${extensionId(id)};
				PRODUCT_NAME = "$(TARGET_NAME)";
				SKIP_INSTALL = YES;
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = "1,2";
			};
			name = ${title};
		};
`;
}

export const TARGET_TEXT = `		${TARGET} = {
			isa = PBXNativeTarget;
			buildConfigurationList = ${CONFIGURATIONS};
			buildPhases = (
				${SOURCES},
			);
			buildRules = (
			);
			dependencies = (
			);
			name = ${EXTENSION};
			productName = ${EXTENSION};
			productReference = ${PRODUCT};
			productType = "com.apple.product-type.app-extension";
		};
`;

export const LINKS_TEXT = `/* Begin PBXContainerItemProxy section */
		${PROXY} = {
			isa = PBXContainerItemProxy;
			containerPortal = ${PROJECT};
			proxyType = 1;
			remoteGlobalIDString = ${TARGET.slice(0, 24)};
			remoteInfo = ${EXTENSION};
		};
/* End PBXContainerItemProxy section */

/* Begin PBXCopyFilesBuildPhase section */
		${EMBED} = {
			isa = PBXCopyFilesBuildPhase;
			buildActionMask = 2147483647;
			dstPath = "";
			dstSubfolderSpec = 13;
			files = (
				${EMBEDDED},
			);
			name = "Embed Foundation Extensions";
			runOnlyForDeploymentPostprocessing = 0;
		};
/* End PBXCopyFilesBuildPhase section */

/* Begin PBXTargetDependency section */
		${DEPENDENCY} = {
			isa = PBXTargetDependency;
			target = ${TARGET};
			targetProxy = ${PROXY};
		};
/* End PBXTargetDependency section */

`;

export function xcodeTarget(id: string): string {
	return `${configuration(DEBUG, "Debug", id)}${configuration(RELEASE, "Release", id)}`;
}

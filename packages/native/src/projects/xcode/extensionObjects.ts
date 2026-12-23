import type { AppExtension } from "#projects/Part.ts";
import { objectId } from "#projects/xcode/objectId.ts";

export interface ExtensionObjects {
	readonly configurations: string;
	readonly debug: string;
	readonly dependency: string;
	readonly embedded: string;
	readonly entitlements: string;
	readonly extension: AppExtension;
	readonly folder: string;
	readonly group: string;
	readonly info: string;
	readonly product: string;
	readonly proxy: string;
	readonly release: string;
	readonly resources: string;
	readonly sources: string;
	readonly target: string;
}

// The first owner of ids is the push part's own code in the app.
const FIRST = 2;

export function extensionObjects(extension: AppExtension, index: number): ExtensionObjects {
	const { name } = extension;
	function object(number: number, comment: string): string {
		return `${objectId(FIRST + index, number)} /* ${comment} */`;
	}
	return {
		configurations: object(1, `Build configuration list for PBXNativeTarget "${name}"`),
		debug: object(2, "Debug"),
		dependency: object(3, "PBXTargetDependency"),
		embedded: object(4, `${name}.appex in Embed Foundation Extensions`),
		entitlements: object(5, `${name}.entitlements`),
		extension,
		folder: object(6, `${name} code`),
		group: object(7, name),
		info: object(8, "Info.plist"),
		product: object(9, `${name}.appex`),
		proxy: object(10, "PBXContainerItemProxy"),
		release: object(11, "Release"),
		resources: object(12, "Resources"),
		sources: object(13, "Sources"),
		target: object(14, name),
	};
}
